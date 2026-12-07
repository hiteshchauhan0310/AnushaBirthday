import { useEffect, useMemo, useState } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { PerformanceMonitor } from '@react-three/drei'
import { MeshReflectorMaterial, Stars } from '@react-three/drei'
import * as THREE from 'three'
import { Fireworks } from '../../components/3d/Fireworks'
import { PostFX } from '../../components/3d/PostFX'
import { getQuality } from '../../utils/env'
import { rig } from '../../utils/rig'

const skyVert = /* glsl */ `varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`
const skyFrag = /* glsl */ `
precision highp float; varying vec3 vP;
void main(){
  float h = normalize(vP).y;
  vec3 top = vec3(0.012,0.008,0.03);
  vec3 mid = vec3(0.06,0.02,0.07);
  vec3 low = vec3(0.22,0.06,0.1);
  vec3 c = mix(low, mid, smoothstep(-0.05, 0.28, h));
  c = mix(c, top, smoothstep(0.2, 0.9, h));
  gl_FragColor = vec4(c, 1.0);
}
`

function Sky() {
  return (
    <mesh>
      <sphereGeometry args={[180, 32, 20]} />
      <shaderMaterial vertexShader={skyVert} fragmentShader={skyFrag} side={THREE.BackSide} depthWrite={false} toneMapped={false} />
    </mesh>
  )
}

function Ridge({ z, h, seed, color }: { z: number; h: number; seed: number; color: string }) {
  const geo = useMemo(() => {
    const shape = new THREE.Shape()
    const W = 220
    shape.moveTo(-W, -6)
    for (let i = 0; i <= 80; i++) {
      const x = -W + (i / 80) * W * 2
      const y = h * (0.5 + 0.5 * Math.sin(i * 0.31 + seed) * Math.cos(i * 0.13 + seed * 2)) + Math.sin(i * 0.9 + seed) * 0.8
      shape.lineTo(x, Math.max(0, y))
    }
    shape.lineTo(W, -6)
    return new THREE.ShapeGeometry(shape)
  }, [h, seed])
  useEffect(() => () => geo.dispose(), [geo])
  return (
    <mesh geometry={geo} position={[0, -1, z]}>
      <meshBasicMaterial color={color} />
    </mesh>
  )
}

function Rig() {
  useFrame(({ camera }) => {
    const p = rig.finale
    const e = p * p * (3 - 2 * p)
    camera.position.set(Math.sin(p * 1.4) * 3, 1.6 + e * 11, 16 + e * 34)
    camera.lookAt(0, 12 + e * 4, -60)
    const cam = camera as THREE.PerspectiveCamera
    const fov = 48 + e * 14
    if (Math.abs(cam.fov - fov) > 0.05) { cam.fov = fov; cam.updateProjectionMatrix() }
  })
  return null
}

export default function FinaleCanvas({ onReady }: { onReady?: () => void }) {
  const base = useMemo(() => getQuality(), [])
  const [low, setLow] = useState(false)
  const q = useMemo(() => (low ? { ...base, dpr: [1, 1] as [number, number], bloom: false, particles: 0.3 } : base), [base, low])
  return (
    <Canvas
      dpr={q.dpr}
      camera={{ fov: 48, near: 0.1, far: 400, position: [0, 1.6, 16] }}
      gl={{ antialias: false, powerPreference: 'high-performance', toneMapping: THREE.ACESFilmicToneMapping }}
      onCreated={() => onReady?.()}
      style={{ position: 'absolute', inset: 0 }}
      aria-hidden
    >
      <color attach="background" args={['#0b0614']} />
      <PerformanceMonitor bounds={() => [32, 60]} onDecline={() => setLow(true)} flipflops={2} />
      <Rig />
      <Sky />
      <Stars radius={150} depth={60} count={Math.round(2600 * q.particles)} factor={5} saturation={0} fade speed={0.4} />
      <Ridge z={-120} h={9} seed={1.3} color="#1a0a14" />
      <Ridge z={-90} h={7} seed={4.1} color="#0d050c" />
      <Ridge z={-60} h={5} seed={7.7} color="#050205" />
      {/* still water to catch the light */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1, -20]}>
        <planeGeometry args={[400, 220]} />
        {q.reflect ? (
          <MeshReflectorMaterial color="#05030a" roughness={0.35} metalness={0.6} blur={[200, 60]} resolution={512} mixBlur={1} mixStrength={5} mirror={0.8} depthScale={0.1} />
        ) : (
          <meshStandardMaterial color="#05030a" roughness={0.4} metalness={0.6} />
        )}
      </mesh>
      <Fireworks max={Math.round(2000 * Math.max(0.4, q.particles))} rate={() => 0.4 + rig.finale * 2.2} />
      {q.bloom && <PostFX quality={q} bloom={1.25} dof={false} vignette={0.6} grain={0.06} />}
    </Canvas>
  )
}
