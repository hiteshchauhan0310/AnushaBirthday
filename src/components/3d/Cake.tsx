import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { rng, candleTexture, creamBump } from './textures'
import { Flame } from './Flame'
import { CAKE_TOP, CANDLE_HEIGHTS, STAND_H, candlePosition } from './cakeLayout'

const BUTTERCREAM = '#efe0cd'

interface Tier { r: number; h: number; y: number }
const TIERS: Tier[] = [
  { r: 1.32, h: 0.78, y: 0.06 },
  { r: 0.96, h: 0.66, y: 0.84 },
  { r: 0.64, h: 0.56, y: 1.5 },
]
/** Instanced ganache drips hanging from a tier's top edge. */
function Drips({ tier, seed }: { tier: Tier; seed: number }) {
  const ref = useRef<THREE.InstancedMesh>(null)
  const count = Math.round(tier.r * 22)
  useLayoutEffect(() => {
    const r = rng(seed)
    const m = new THREE.Matrix4()
    const q = new THREE.Quaternion()
    const s = new THREE.Vector3()
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + (r() - 0.5) * 0.06
      const len = 0.05 + Math.pow(r(), 2.2) * 0.34
      const px = Math.cos(a) * (tier.r + 0.005)
      const pz = Math.sin(a) * (tier.r + 0.005)
      const py = tier.y + tier.h - len / 2 - 0.02
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), -a)
      s.set(1, len / 0.1, 1)
      m.compose(new THREE.Vector3(px, py, pz), q, s)
      ref.current!.setMatrixAt(i, m)
    }
    ref.current!.instanceMatrix.needsUpdate = true
  }, [count, tier, seed])
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, count]} castShadow>
      <capsuleGeometry args={[0.042, 0.1, 6, 10]} />
      <meshPhysicalMaterial color="#4a0b1a" roughness={0.16} clearcoat={1} clearcoatRoughness={0.06} />
    </instancedMesh>
  )
}

/** Ring of champagne pearls around the base of a tier. */
function Pearls({ r, y, n }: { r: number; y: number; n: number }) {
  const ref = useRef<THREE.InstancedMesh>(null)
  useLayoutEffect(() => {
    const m = new THREE.Matrix4()
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2
      m.makeTranslation(Math.cos(a) * r, y, Math.sin(a) * r)
      ref.current!.setMatrixAt(i, m)
    }
    ref.current!.instanceMatrix.needsUpdate = true
  }, [r, y, n])
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, n]} castShadow receiveShadow>
      <sphereGeometry args={[0.05, 14, 10]} />
      <meshPhysicalMaterial color="#b89655" metalness={0.8} roughness={0.38} />
    </instancedMesh>
  )
}

function Berries() {
  const items = useMemo(() => {
    const r = rng(11)
    return Array.from({ length: 11 }, (_, i) => {
      const a = r() * Math.PI * 2
      const d = 0.08 + r() * 0.14
      return { p: [Math.cos(a) * d * 0.5 + (i % 2 ? 0.06 : -0.05), 0, Math.sin(a) * d * 0.5] as [number, number, number], s: 0.045 + r() * 0.03 }
    })
  }, [])
  return (
    <group position={[0, CAKE_TOP + 0.03, 0]}>
      {items.map((b, i) => (
        <mesh key={i} position={[b.p[0], b.s * 0.7, b.p[2]]} castShadow>
          <sphereGeometry args={[b.s, 20, 16]} />
          <meshPhysicalMaterial color={i % 3 === 0 ? '#2b0a24' : '#8f0f2c'} roughness={0.2} clearcoat={1} clearcoatRoughness={0.08} />
        </mesh>
      ))}
    </group>
  )
}

function GoldLeaf() {
  const flakes = useMemo(() => {
    const r = rng(77)
    return Array.from({ length: 26 }, () => {
      const t = Math.floor(r() * 3)
      const tier = TIERS[t]
      const a = r() * Math.PI * 2
      const onTop = r() > 0.45
      const rad = onTop ? r() * (tier.r - 0.12) : tier.r + 0.012
      const y = onTop ? tier.y + tier.h + 0.012 : tier.y + 0.1 + r() * (tier.h - 0.25)
      return { pos: [Math.cos(a) * rad, y, Math.sin(a) * rad] as [number, number, number], rot: [onTop ? -Math.PI / 2 : 0, onTop ? 0 : -a + Math.PI / 2, r() * 3] as [number, number, number], s: 0.03 + r() * 0.05 }
    })
  }, [])
  return (
    <>
      {flakes.map((f, i) => (
        <mesh key={i} position={f.pos} rotation={f.rot}>
          <circleGeometry args={[f.s, 5]} />
          <meshStandardMaterial color="#e6c06a" metalness={1} roughness={0.2} side={THREE.DoubleSide} emissive="#6b4a12" emissiveIntensity={0.25} />
        </mesh>
      ))}
    </>
  )
}

/** Pedestal cake stand: weighted foot, turned stem, wide plate with a gold rim. */
function Stand() {
  const geo = useMemo(() => {
    const H = STAND_H
    const pts = [
      [0, 0], [1.0, 0], [1.06, 0.012], [1.06, 0.04], [0.9, 0.07], [0.5, 0.1], [0.2, 0.16], [0.14, 0.22], [0.2, 0.3], [0.12, 0.36], [0.12, 0.42], [0.3, 0.46], [0.9, H - 0.08], [1.6, H - 0.045], [1.78, H - 0.03], [1.86, H - 0.005], [1.88, H + 0.0], [1.84, H + 0.004], [1.7, H + 0.0], [0, H + 0.0],
    ].map(([x, y]) => new THREE.Vector2(x, y))
    return new THREE.LatheGeometry(pts, 96)
  }, [])
  useEffect(() => () => geo.dispose(), [geo])
  return (
    <group>
      <mesh geometry={geo} castShadow receiveShadow>
        <meshPhysicalMaterial color="#f4ece0" roughness={0.16} clearcoat={1} clearcoatRoughness={0.05} />
      </mesh>
      <mesh position={[0, STAND_H - 0.01, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.86, 0.012, 8, 128]} />
        <meshStandardMaterial color="#d8b878" metalness={1} roughness={0.22} />
      </mesh>
      <mesh position={[0, 0.02, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.02, 0.01, 8, 96]} />
        <meshStandardMaterial color="#d8b878" metalness={1} roughness={0.22} />
      </mesh>
    </group>
  )
}

/** Piped buttercream shells along the top edge of a tier. */
function Piping({ r, y, n }: { r: number; y: number; n: number }) {
  const ref = useRef<THREE.InstancedMesh>(null)
  useLayoutEffect(() => {
    const m = new THREE.Matrix4()
    const q = new THREE.Quaternion()
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), -a)
      m.compose(new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r), q, new THREE.Vector3(1, 1.15, 1.5))
      ref.current!.setMatrixAt(i, m)
    }
    ref.current!.instanceMatrix.needsUpdate = true
  }, [r, y, n])
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, n]} castShadow>
      <sphereGeometry args={[0.04, 12, 8]} />
      <meshPhysicalMaterial color="#f6ead8" roughness={0.45} sheen={0.7} sheenColor="#fff4e2" />
    </instancedMesh>
  )
}

function Candle({ index }: { index: number }) {
  const h = CANDLE_HEIGHTS[index]
  const tex = useMemo(() => {
    const t = candleTexture(index % 2 ? '#f1e7d6' : '#e8d6c0', '#c9a45e')
    t.repeat.set(1, 2)
    return t
  }, [index])
  useEffect(() => () => tex.dispose(), [tex])
  const [x, y, z] = candlePosition(index)
  return (
    <group position={[x, y, z]}>
      <mesh position={[0, h / 2, 0]} castShadow>
        <cylinderGeometry args={[0.024, 0.027, h, 24]} />
        <meshPhysicalMaterial map={tex} roughness={0.5} sheen={0.6} sheenColor="#fff3d8" />
      </mesh>
      <mesh position={[0, h + 0.012, 0]}>
        <cylinderGeometry args={[0.006, 0.006, 0.05, 6]} />
        <meshStandardMaterial color="#120a08" roughness={1} />
      </mesh>
      <mesh position={[0, h + 0.002, 0]}>
        <sphereGeometry args={[0.022, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#f7ecd6" emissive="#ff9b3a" emissiveIntensity={0.7} />
      </mesh>
      <Flame index={index} position={[0, h + 0.03, 0]} />
    </group>
  )
}

export function Cake() {
  const bump = useMemo(() => creamBump(), [])
  useEffect(() => () => bump.dispose(), [bump])
  return (
    <group>
      <Stand />
      <group position={[0, STAND_H, 0]}>
      {TIERS.map((t, i) => (
        <group key={i}>
          <mesh position={[0, t.y + t.h / 2, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[t.r, t.r, t.h, 96]} />
            <meshPhysicalMaterial color={BUTTERCREAM} roughness={0.5} sheen={0.7} sheenColor="#fff4e2" sheenRoughness={0.5} bumpMap={bump} bumpScale={0.8} />
          </mesh>
          {/* ganache disc */}
          <mesh position={[0, t.y + t.h - 0.015, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[t.r + 0.012, t.r + 0.012, 0.05, 96]} />
            <meshPhysicalMaterial color="#4a0b1a" roughness={0.16} clearcoat={1} clearcoatRoughness={0.05} />
          </mesh>
          <Drips tier={t} seed={20 + i} />
          <Pearls r={t.r + 0.02} y={t.y + 0.045} n={Math.round(t.r * 36)} />
          <Piping r={t.r - 0.09} y={t.y + t.h + 0.05} n={Math.round(t.r * 30)} />
          {i < 2 && (
            <mesh position={[0, t.y + t.h * 0.5, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[t.r + 0.006, 0.012, 8, 120]} />
              <meshStandardMaterial color="#d8b878" metalness={1} roughness={0.24} />
            </mesh>
          )}
        </group>
      ))}
      <Berries />
      <GoldLeaf />
      {CANDLE_HEIGHTS.map((_, i) => (
        <Candle key={i} index={i} />
      ))}
      </group>
    </group>
  )
}
