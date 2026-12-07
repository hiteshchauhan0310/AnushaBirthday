import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { rig } from '../../utils/rig'
import { softSpriteTexture } from './textures'

type Kind = 'smoke' | 'ember'

const vert = /* glsl */ `
attribute float aSize; attribute float aAlpha; attribute vec3 aColor;
varying float vAlpha; varying vec3 vColor;
uniform float uScale;
void main(){
  vAlpha = aAlpha; vColor = aColor;
  vec4 mv = modelViewMatrix * vec4(position,1.0);
  gl_PointSize = aSize * uScale / -mv.z;
  gl_Position = projectionMatrix * mv;
}
`
const frag = /* glsl */ `
precision highp float;
uniform sampler2D uMap;
varying float vAlpha; varying vec3 vColor;
void main(){
  vec4 t = texture2D(uMap, gl_PointCoord);
  gl_FragColor = vec4(vColor, t.a * vAlpha);
}
`

/**
 * Pooled CPU particle emitter used for candle smoke (soft, rising, expanding)
 * and glowing embers (tiny, additive, drifting). Consumes rig.emit requests.
 */
export function Particles({ kind, max = 400 }: { kind: Kind; max?: number }) {
  const pts = useRef<THREE.Points>(null)
  const tex = useMemo(() => softSpriteTexture(), [])
  const data = useMemo(
    () => ({
      pos: new Float32Array(max * 3),
      vel: new Float32Array(max * 3),
      age: new Float32Array(max).fill(99),
      life: new Float32Array(max).fill(1),
      size: new Float32Array(max),
      alpha: new Float32Array(max),
      color: new Float32Array(max * 3),
      baseSize: new Float32Array(max),
      cursor: 0,
    }),
    [max],
  )
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(data.pos, 3))
    g.setAttribute('aSize', new THREE.BufferAttribute(data.size, 1))
    g.setAttribute('aAlpha', new THREE.BufferAttribute(data.alpha, 1))
    g.setAttribute('aColor', new THREE.BufferAttribute(data.color, 3))
    return g
  }, [data])
  const uniforms = useMemo(() => ({ uMap: { value: tex }, uScale: { value: 600 } }), [tex])

  useEffect(
    () => () => {
      geo.dispose()
      tex.dispose()
    },
    [geo, tex],
  )

  useFrame((state, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05)
    uniforms.uScale.value = state.size.height * state.viewport.dpr * 1.4
    // consume emit requests
    for (let q = rig.emit.length - 1; q >= 0; q--) {
      const e = rig.emit[q]
      if (e.kind !== kind) continue
      for (let n = 0; n < e.n; n++) {
        const i = data.cursor++ % max
        data.pos[i * 3] = e.x + (Math.random() - 0.5) * 0.02
        data.pos[i * 3 + 1] = e.y
        data.pos[i * 3 + 2] = e.z + (Math.random() - 0.5) * 0.02
        data.age[i] = 0
        if (kind === 'smoke') {
          data.life[i] = 2.6 + Math.random() * 1.6
          data.vel[i * 3] = (Math.random() - 0.5) * 0.05
          data.vel[i * 3 + 1] = 0.22 + Math.random() * 0.14
          data.vel[i * 3 + 2] = (Math.random() - 0.5) * 0.05
          data.baseSize[i] = 0.05 + Math.random() * 0.05
          const g = 0.55 + Math.random() * 0.25
          data.color.set([g, g * 0.97, g * 0.95], i * 3)
        } else {
          data.life[i] = 1.2 + Math.random() * 1.6
          data.vel[i * 3] = (Math.random() - 0.5) * 0.35
          data.vel[i * 3 + 1] = 0.25 + Math.random() * 0.55
          data.vel[i * 3 + 2] = (Math.random() - 0.5) * 0.35
          data.baseSize[i] = 0.012 + Math.random() * 0.012
          data.color.set([1.0, 0.45 + Math.random() * 0.25, 0.12], i * 3)
        }
      }
      rig.emit.splice(q, 1)
    }
    for (let i = 0; i < max; i++) {
      if (data.age[i] > data.life[i]) {
        data.alpha[i] = 0
        continue
      }
      data.age[i] += dt
      const t = data.age[i] / data.life[i]
      if (kind === 'smoke') {
        data.vel[i * 3] += Math.sin(data.age[i] * 2 + i) * 0.04 * dt
        data.vel[i * 3 + 1] *= 1 - 0.18 * dt
        data.size[i] = data.baseSize[i] * (1 + t * 7)
        data.alpha[i] = Math.sin(Math.min(1, t * 4) * Math.PI * 0.5) * (1 - t) * 0.34
      } else {
        data.vel[i * 3] += (Math.random() - 0.5) * 0.8 * dt
        data.vel[i * 3 + 2] += (Math.random() - 0.5) * 0.8 * dt
        data.size[i] = data.baseSize[i] * (1 - t * 0.6)
        data.alpha[i] = (1 - t) * (0.6 + Math.random() * 0.4)
      }
      data.pos[i * 3] += data.vel[i * 3] * dt
      data.pos[i * 3 + 1] += data.vel[i * 3 + 1] * dt
      data.pos[i * 3 + 2] += data.vel[i * 3 + 2] * dt
    }
    const g = pts.current!.geometry
    g.attributes.position.needsUpdate = true
    g.attributes.aSize.needsUpdate = true
    g.attributes.aAlpha.needsUpdate = true
    g.attributes.aColor.needsUpdate = true
  })

  return (
    <points ref={pts} geometry={geo} frustumCulled={false} renderOrder={kind === 'smoke' ? 5 : 6}>
      <shaderMaterial
        uniforms={uniforms}
        vertexShader={vert}
        fragmentShader={frag}
        transparent
        depthWrite={false}
        blending={kind === 'ember' ? THREE.AdditiveBlending : THREE.NormalBlending}
        toneMapped={kind === 'smoke'}
      />
    </points>
  )
}
