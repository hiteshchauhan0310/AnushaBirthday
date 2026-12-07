import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { MeshReflectorMaterial, Sparkles } from '@react-three/drei'
import * as THREE from 'three'
import { Curtain, Valance } from './Curtain'
import { LightShaft } from './LightShaft'
import { wallTexture, woodTexture } from './textures'
import { rig } from '../../utils/rig'
import type { Quality } from '../../utils/env'

const GOLD = { color: '#d8b878', metalness: 1, roughness: 0.28 }

function Stage({ reflect }: { reflect: boolean }) {
  const wood = useMemo(() => {
    const t = woodTexture(9, 9, '#1d100b')
    t.repeat.set(2, 3)
    return t
  }, [])
  const wall = useMemo(() => wallTexture(), [])
  useEffect(
    () => () => {
      wood.dispose()
      wall.dispose()
    },
    [wood, wall],
  )
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -3]} receiveShadow>
        <planeGeometry args={[26, 18]} />
        {reflect ? (
          <MeshReflectorMaterial map={wood} color="#d6b4a0" roughness={0.5} metalness={0.2} blur={[300, 90]} resolution={768} mixBlur={1} mixStrength={14} mirror={0.7} depthScale={0.5} />
        ) : (
          <meshStandardMaterial map={wood} color="#d6b4a0" roughness={0.38} metalness={0.2} />
        )}
      </mesh>
      <mesh position={[0, 6, -11]}>
        <planeGeometry args={[34, 16]} />
        <meshStandardMaterial map={wall} emissiveMap={wall} emissive="#ffffff" emissiveIntensity={1.1} roughness={1} />
      </mesh>
      {/* proscenium */}
      <mesh position={[-6.1, 4, 0.1]} castShadow>
        <boxGeometry args={[0.55, 8.4, 0.6]} />
        <meshStandardMaterial {...GOLD} />
      </mesh>
      <mesh position={[6.1, 4, 0.1]} castShadow>
        <boxGeometry args={[0.55, 8.4, 0.6]} />
        <meshStandardMaterial {...GOLD} />
      </mesh>
      <mesh position={[0, 8.2, 0.1]} castShadow>
        <boxGeometry args={[12.8, 0.5, 0.6]} />
        <meshStandardMaterial {...GOLD} />
      </mesh>
      <mesh position={[0, 7.9, 0.45]}>
        <boxGeometry args={[12.2, 0.06, 0.12]} />
        <meshStandardMaterial {...GOLD} emissive="#6b4a12" emissiveIntensity={0.3} />
      </mesh>
      <group position={[0, 7.1, 0.25]}>
        <Valance />
      </group>
      {/* dark wings to hide the edges */}
      <mesh position={[-13, 5, -2]}>
        <boxGeometry args={[12, 14, 16]} />
        <meshStandardMaterial color="#060205" />
      </mesh>
      <mesh position={[13, 5, -2]}>
        <boxGeometry args={[12, 14, 16]} />
        <meshStandardMaterial color="#060205" />
      </mesh>
      <mesh position={[0, 15, -2]}>
        <boxGeometry args={[40, 6, 20]} />
        <meshStandardMaterial color="#060205" />
      </mesh>
    </group>
  )
}

function Footlights({ n }: { n: number }) {
  const ref = useRef<THREE.InstancedMesh>(null)
  useEffect(() => {
    const m = new THREE.Matrix4()
    for (let i = 0; i < n; i++) {
      m.makeTranslation(-5.4 + (i / (n - 1)) * 10.8, 0.12, 4.4)
      ref.current!.setMatrixAt(i, m)
    }
    ref.current!.instanceMatrix.needsUpdate = true
  }, [n])
  const mat = useRef<THREE.MeshBasicMaterial>(null)
  useFrame(() => {
    mat.current?.color.setRGB(1.6 * rig.stageLights, 1.1 * rig.stageLights, 0.5 * rig.stageLights)
  })
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, n]}>
      <sphereGeometry args={[0.07, 12, 8]} />
      <meshBasicMaterial ref={mat} toneMapped={false} />
    </instancedMesh>
  )
}

function Spots({ shadowMap }: { shadowMap: number }) {
  const a = useRef<THREE.SpotLight>(null)
  const b = useRef<THREE.SpotLight>(null)
  const c = useRef<THREE.SpotLight>(null)
  const front = useRef<THREE.PointLight>(null)
  const amb = useRef<THREE.AmbientLight>(null)
  const tgt = useMemo(() => {
    const o = new THREE.Object3D()
    o.position.set(0, 0.5, -3)
    return o
  }, [])
  useFrame(() => {
    const s = rig.stageLights
    if (a.current) a.current.intensity = 700 * s
    if (b.current) b.current.intensity = 300 * s
    if (c.current) c.current.intensity = 300 * s
    // keeps closed curtains readable even before the stage lights rise
    if (front.current) front.current.intensity = 45 + 50 * s
    if (amb.current) amb.current.intensity = 0.8 + 0.8 * s
  })
  return (
    <>
      <primitive object={tgt} />
      <ambientLight ref={amb} color="#3b2230" />
      <spotLight ref={a} position={[0, 12, 3]} angle={0.34} penumbra={1} color="#ffd6a0" decay={1.4} castShadow shadow-mapSize={[shadowMap, shadowMap]} shadow-bias={-0.0005} shadow-normalBias={0.04} target={tgt} />
      <spotLight ref={b} position={[-6.5, 11, 4]} angle={0.3} penumbra={1} color="#ffc98c" decay={1.4} target={tgt} />
      <spotLight ref={c} position={[6.5, 11, 4]} angle={0.3} penumbra={1} color="#e8d2ff" decay={1.4} target={tgt} />
      <pointLight ref={front} position={[0, 5.5, 9]} color="#ffc590" decay={2} distance={30} />
    </>
  )
}

export function TheatreScene3D({ quality }: { quality: Quality }) {
  return (
    <>
      <color attach="background" args={['#050206']} />
      <fog attach="fog" args={['#050206', 12, 34]} />
      <Spots shadowMap={quality.shadowMap} />
      <Stage reflect={quality.reflect} />
      <Curtain side={-1} segs={quality.curtainSegs} />
      <Curtain side={1} segs={quality.curtainSegs} />
      <Footlights n={14} />
      <LightShaft from={[0, 12, 3]} to={[0, 0.4, -3]} radius={2.6} color="#ffd9a8" intensity={0.2} live={() => rig.stageLights} />
      <LightShaft from={[-6.5, 11, 4]} to={[-0.5, 0.4, -3]} radius={2.1} color="#ffc98c" intensity={0.12} live={() => rig.stageLights} />
      <LightShaft from={[6.5, 11, 4]} to={[0.5, 0.4, -3]} radius={2.1} color="#e8d2ff" intensity={0.1} live={() => rig.stageLights} />
      <Sparkles count={Math.round(150 * quality.particles)} scale={[10, 8, 9]} position={[0, 4, -1]} size={3} speed={0.16} opacity={0.55} color="#ffe2b0" noise={0.8} />
    </>
  )
}
