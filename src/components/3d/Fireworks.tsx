import { useEffect, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { softSpriteTexture } from './textures'

export interface LaunchRequest { x: number; y: number; z?: number }
/** Click/tap launches and scripted salvos push here; the component drains it every frame. */
export const launchQueue: LaunchRequest[] = []

const PALETTES: THREE.Color[][] = [
  ['#ffe2a6', '#e8c070', '#fff4da'],
  ['#e9a9b6', '#f6d2d8', '#ffe2a6'],
  ['#b9a3f0', '#e9d9ff', '#ffe2a6'],
  ['#fff4da', '#ffd98a', '#e8c070'],
].map(p => p.map(c => new THREE.Color(c)))

interface Rocket { x: number; y: number; z: number; vx: number; vy: number; tx: number; ty: number; alive: boolean; trailT: number }

/**
 * Fireworks as streaked sparks: each particle is a short line segment from its
 * previous position to its current one, so motion leaves elegant light trails
 * with no extra geometry. Rockets climb with a gold trail before bursting.
 */
export function Fireworks({ max = 3200, auto = true, rate = () => 1 }: { max?: number; auto?: boolean; rate?: () => number }) {
  const S = useMemo(() => ({
    pos: new Float32Array(max * 3),
    vel: new Float32Array(max * 3),
    age: new Float32Array(max).fill(99),
    life: new Float32Array(max).fill(1),
    col: new Float32Array(max * 3),
    kind: new Uint8Array(max), // 0 spark, 1 trail
    lp: new Float32Array(max * 6),
    lc: new Float32Array(max * 6),
    pp: new Float32Array(max * 3),
    pc: new Float32Array(max * 3),
    cursor: 0,
    rockets: [] as Rocket[],
    next: 0.6,
  }), [max])

  const lineGeo = useMemo(() => {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(S.lp, 3))
    g.setAttribute('color', new THREE.BufferAttribute(S.lc, 3))
    return g
  }, [S])
  const pointGeo = useMemo(() => {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(S.pp, 3))
    g.setAttribute('color', new THREE.BufferAttribute(S.pc, 3))
    return g
  }, [S])
  const sprite = useMemo(() => softSpriteTexture(), [])
  useEffect(() => () => { lineGeo.dispose(); pointGeo.dispose(); sprite.dispose() }, [lineGeo, pointGeo, sprite])

  const spawn = (x: number, y: number, z: number, vx: number, vy: number, vz: number, life: number, c: THREE.Color, kind: 0 | 1) => {
    const i = S.cursor++ % max
    S.pos.set([x, y, z], i * 3)
    S.vel.set([vx, vy, vz], i * 3)
    S.age[i] = 0
    S.life[i] = life
    S.col.set([c.r, c.g, c.b], i * 3)
    S.kind[i] = kind
  }

  const burst = (x: number, y: number, z: number) => {
    const pal = PALETTES[Math.floor(Math.random() * PALETTES.length)]
    const n = 150 + Math.floor(Math.random() * 70)
    const speed = 9 + Math.random() * 7
    const ring = Math.random() > 0.55
    for (let k = 0; k < n; k++) {
      const u = Math.random() * 2 - 1
      const t = Math.random() * Math.PI * 2
      const r = Math.sqrt(1 - u * u)
      let dx = r * Math.cos(t), dy = u, dz = r * Math.sin(t)
      if (ring) { dy = dy * 0.12; const m = Math.hypot(dx, dy, dz); dx /= m; dy /= m; dz /= m }
      const sp = speed * (ring ? 0.9 + Math.random() * 0.2 : 0.35 + Math.random() * 0.65)
      spawn(x, y, z, dx * sp, dy * sp, dz * sp, 1.7 + Math.random() * 1.5, pal[Math.floor(Math.random() * pal.length)], 0)
    }
  }

  const launch = (tx: number, ty: number, z = -50) => {
    S.rockets.push({ x: tx + (Math.random() - 0.5) * 6, y: -2, z, vx: 0, vy: 0, tx, ty, alive: true, trailT: 0 })
  }

  useFrame((_, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05)
    while (launchQueue.length) {
      const q = launchQueue.pop()!
      launch(q.x, q.y, q.z ?? -50)
    }
    if (auto) {
      S.next -= dt * rate()
      if (S.next <= 0 && rate() > 0.05) {
        const salvo = rate() > 1.6 ? 3 : 1
        for (let s = 0; s < salvo; s++) launch((Math.random() - 0.5) * 70, 18 + Math.random() * 18, -40 - Math.random() * 30)
        S.next = 0.55 + Math.random() * 0.9
      }
    }
    // rockets
    for (const r of S.rockets) {
      if (!r.alive) continue
      const dx = r.tx - r.x, dy = r.ty - r.y
      const dist = Math.hypot(dx, dy)
      const sp = 26 * (0.55 + Math.min(1, dist / r.ty) * 0.6)
      r.x += (dx / dist) * sp * dt
      r.y += (dy / dist) * sp * dt
      r.trailT += dt
      if (r.trailT > 0.012) {
        r.trailT = 0
        spawn(r.x, r.y, r.z, (Math.random() - 0.5) * 0.8, -1.2 - Math.random(), (Math.random() - 0.5) * 0.8, 0.7 + Math.random() * 0.4, PALETTES[0][1], 1)
      }
      if (dist < 1.2) { r.alive = false; burst(r.x, r.y, r.z) }
    }
    S.rockets = S.rockets.filter(r => r.alive)
    // particles
    for (let i = 0; i < max; i++) {
      const o = i * 3
      const l = i * 6
      if (S.age[i] > S.life[i]) {
        S.lc.fill(0, l, l + 6)
        S.pc.fill(0, o, o + 3)
        continue
      }
      S.age[i] += dt
      const t = Math.min(1, S.age[i] / S.life[i])
      const px = S.pos[o], py = S.pos[o + 1], pz = S.pos[o + 2]
      if (S.kind[i] === 0) {
        const drag = Math.pow(0.12, dt)
        S.vel[o] *= drag
        S.vel[o + 1] = S.vel[o + 1] * drag - 5.2 * dt
        S.vel[o + 2] *= drag
      }
      S.pos[o] += S.vel[o] * dt
      S.pos[o + 1] += S.vel[o + 1] * dt
      S.pos[o + 2] += S.vel[o + 2] * dt
      const fade = Math.pow(Math.max(0, 1 - t), 1.4) * (S.kind[i] === 0 ? 1.2 + 0.5 * Math.sin(S.age[i] * 40 + i) : 0.9)
      // streak: tail trails the head by ~ a few frames of velocity
      S.lp[l] = px - S.vel[o] * 0.05; S.lp[l + 1] = py - S.vel[o + 1] * 0.05; S.lp[l + 2] = pz - S.vel[o + 2] * 0.05
      S.lp[l + 3] = S.pos[o]; S.lp[l + 4] = S.pos[o + 1]; S.lp[l + 5] = S.pos[o + 2]
      const cr = S.col[o] * fade, cg = S.col[o + 1] * fade, cb = S.col[o + 2] * fade
      S.lc[l] = 0; S.lc[l + 1] = 0; S.lc[l + 2] = 0; S.lc[l + 3] = cr; S.lc[l + 4] = cg; S.lc[l + 5] = cb
      S.pp[o] = S.pos[o]; S.pp[o + 1] = S.pos[o + 1]; S.pp[o + 2] = S.pos[o + 2]
      S.pc[o] = cr; S.pc[o + 1] = cg; S.pc[o + 2] = cb
    }
    lineGeo.attributes.position.needsUpdate = true
    lineGeo.attributes.color.needsUpdate = true
    pointGeo.attributes.position.needsUpdate = true
    pointGeo.attributes.color.needsUpdate = true
  })

  return (
    <>
      <lineSegments geometry={lineGeo} frustumCulled={false}>
        <lineBasicMaterial vertexColors transparent blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
      </lineSegments>
      <points geometry={pointGeo} frustumCulled={false}>
        <pointsMaterial vertexColors map={sprite} size={5} sizeAttenuation={false} transparent blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
      </points>
    </>
  )
}
