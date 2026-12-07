import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { rng, softSpriteTexture } from './textures'
import { rig } from '../../utils/rig'
import type { Quality } from '../../utils/env'

const vert = /* glsl */ `
attribute float aSize; attribute vec3 aColor; attribute float aSeed;
varying vec3 vColor; varying float vFade; varying float vTw;
uniform float uScale; uniform float uTime;
void main(){
  vColor = aColor;
  vec4 mv = modelViewMatrix * vec4(position,1.0);
  float d = -mv.z;
  vFade = smoothstep(0.4, 3.0, d) * smoothstep(70.0, 22.0, d);
  vTw = 0.7 + 0.3 * sin(uTime * 1.5 + aSeed * 40.0);
  gl_PointSize = aSize * uScale / max(d, 0.1);
  gl_Position = projectionMatrix * mv;
}
`
const frag = /* glsl */ `
precision highp float;
uniform sampler2D uMap;
varying vec3 vColor; varying float vFade; varying float vTw;
void main(){
  float a = texture2D(uMap, gl_PointCoord).a * vFade * vTw;
  gl_FragColor = vec4(vColor * 1.6, a);
}
`

function Tunnel({ count }: { count: number }) {
  const tex = useMemo(() => softSpriteTexture(), [])
  const uniforms = useMemo(() => ({ uMap: { value: tex }, uScale: { value: 800 }, uTime: { value: 0 } }), [tex])
  const geo = useMemo(() => {
    const r = rng(42)
    const pos = new Float32Array(count * 3)
    const size = new Float32Array(count)
    const col = new Float32Array(count * 3)
    const seed = new Float32Array(count)
    const palette = [new THREE.Color('#e8cf9a'), new THREE.Color('#d8b878'), new THREE.Color('#8e7ab5'), new THREE.Color('#f1e7d6'), new THREE.Color('#b98a92')]
    for (let i = 0; i < count; i++) {
      const a = r() * Math.PI * 2
      const rad = 1.2 + Math.pow(r(), 0.7) * 8
      pos[i * 3] = Math.cos(a) * rad
      pos[i * 3 + 1] = Math.sin(a) * rad * 0.7 + 1.2
      pos[i * 3 + 2] = 8 - r() * 110
      size[i] = 0.025 + Math.pow(r(), 3) * 0.12
      const c = palette[Math.floor(r() * palette.length)]
      col[i * 3] = c.r
      col[i * 3 + 1] = c.g
      col[i * 3 + 2] = c.b
      seed[i] = r()
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    g.setAttribute('aSize', new THREE.BufferAttribute(size, 1))
    g.setAttribute('aColor', new THREE.BufferAttribute(col, 3))
    g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1))
    return g
  }, [count])
  useEffect(() => () => { geo.dispose(); tex.dispose() }, [geo, tex])
  useFrame(({ clock, size, viewport }) => {
    uniforms.uTime.value = clock.elapsedTime
    uniforms.uScale.value = size.height * viewport.dpr * 1.4
  })
  return (
    <points geometry={geo} frustumCulled={false}>
      <shaderMaterial uniforms={uniforms} vertexShader={vert} fragmentShader={frag} transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
    </points>
  )
}

/** Faint ribs that give the corridor a readable sense of depth and speed. */
function Ribs() {
  const rings = useMemo(() => Array.from({ length: 16 }, (_, i) => ({ z: -i * 6.2 + 4, r: 4.6 + (i % 3) * 0.9 })), [])
  return (
    <>
      {rings.map((r, i) => (
        <mesh key={i} position={[0, 1.2, r.z]} scale={[1, 0.7, 1]}>
          <torusGeometry args={[r.r, 0.012, 6, 96]} />
          <meshBasicMaterial color="#d8b878" transparent opacity={0.1} toneMapped={false} depthWrite={false} blending={THREE.AdditiveBlending} />
        </mesh>
      ))}
    </>
  )
}

function Portal() {
  const tex = useMemo(() => softSpriteTexture(), [])
  const mesh = useRef<THREE.Mesh>(null)
  const mat = useRef<THREE.MeshBasicMaterial>(null)
  const light = useRef<THREE.PointLight>(null)
  const camera = useThree(s => s.camera)
  useEffect(() => () => tex.dispose(), [tex])
  useFrame(() => {
    const p = rig.portal
    if (mesh.current) {
      // Sits at the end of the corridor; the camera flies towards it, so it
      // expands through genuine perspective plus a scale-up at the end.
      mesh.current.position.set(0, 1.3, -96)
      mesh.current.quaternion.copy(camera.quaternion)
      const s = 3 + Math.pow(p, 4) * 520
      mesh.current.scale.set(s, s, 1)
    }
    if (mat.current) mat.current.color.setRGB(1.9, 1.35, 0.7).multiplyScalar(0.4 + p * 1.4)
    if (light.current) light.current.intensity = 40 * p
  })
  return (
    <>
      <mesh ref={mesh} renderOrder={10}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial ref={mat} map={tex} transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
      </mesh>
      <pointLight ref={light} position={[0, 1.3, -90]} color="#ffcf8a" decay={1.2} distance={60} />
    </>
  )
}

export function DarknessScene3D({ quality }: { quality: Quality }) {
  return (
    <>
      <color attach="background" args={['#030104']} />
      <Tunnel count={Math.round(2600 * quality.particles)} />
      <Ribs />
      <Portal />
    </>
  )
}
