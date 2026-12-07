import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { MeshReflectorMaterial, Sparkles } from '@react-three/drei'
import * as THREE from 'three'
import { Cake } from './Cake'
import { CAKE_TOP, STAND_H, candleWorld } from './cakeLayout'
import { LightShaft } from './LightShaft'
import { Particles } from './Particles'
import { woodTexture, rng } from './textures'
import { rig } from '../../utils/rig'
import type { Quality } from '../../utils/env'

function Table({ reflect }: { reflect: boolean }) {
  const tex = useMemo(() => {
    const t = woodTexture(5, 7)
    t.repeat.set(3, 3)
    return t
  }, [])
  useEffect(() => () => tex.dispose(), [tex])
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.001, 0]} receiveShadow>
      <circleGeometry args={[14, 64]} />
      {reflect ? (
        <MeshReflectorMaterial
          map={tex}
          color="#7a5a4a"
          roughness={0.62}
          metalness={0.2}
          blur={[260, 80]}
          resolution={512}
          mixBlur={1}
          mixStrength={9}
          mirror={0.5}
          depthScale={0.4}
        />
      ) : (
        <meshStandardMaterial map={tex} color="#7a5a4a" roughness={0.45} metalness={0.2} />
      )}
    </mesh>
  )
}

/** Velvet runner with a gold inlay, rose petals and gold flecks scattered around the stand. */
function Dressing() {
  const petals = useRef<THREE.InstancedMesh>(null)
  const flecks = useRef<THREE.InstancedMesh>(null)
  useEffect(() => {
    const r = rng(31)
    const m = new THREE.Matrix4()
    const q = new THREE.Quaternion()
    const e = new THREE.Euler()
    for (let i = 0; i < 34; i++) {
      const a = r() * Math.PI * 2
      const d = 2.1 + r() * 1.5
      e.set((r() - 0.5) * 0.4, r() * 6.28, (r() - 0.5) * 0.5)
      q.setFromEuler(e)
      const s = 0.07 + r() * 0.06
      m.compose(new THREE.Vector3(Math.cos(a) * d, 0.035, Math.sin(a) * d * 0.9), q, new THREE.Vector3(s * 1.4, s * 0.35, s))
      petals.current!.setMatrixAt(i, m)
    }
    for (let i = 0; i < 70; i++) {
      const a = r() * Math.PI * 2
      const d = 2.0 + r() * 2.4
      e.set(-Math.PI / 2, 0, r() * 6.28)
      q.setFromEuler(e)
      const s = 0.018 + r() * 0.03
      m.compose(new THREE.Vector3(Math.cos(a) * d, 0.026, Math.sin(a) * d * 0.9), q, new THREE.Vector3(s, s, s))
      flecks.current!.setMatrixAt(i, m)
    }
    petals.current!.instanceMatrix.needsUpdate = true
    flecks.current!.instanceMatrix.needsUpdate = true
  }, [])
  return (
    <group>
      <mesh position={[0, 0.012, 0]} receiveShadow>
        <cylinderGeometry args={[3.7, 3.7, 0.024, 96]} />
        <meshPhysicalMaterial color="#3a0a18" roughness={0.9} sheen={1} sheenColor="#9a2a48" sheenRoughness={0.4} />
      </mesh>
      <mesh position={[0, 0.026, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[3.5, 0.012, 6, 128]} />
        <meshStandardMaterial color="#d8b878" metalness={1} roughness={0.28} />
      </mesh>
      <instancedMesh ref={petals} args={[undefined, undefined, 34]} castShadow receiveShadow>
        <sphereGeometry args={[1, 12, 8]} />
        <meshPhysicalMaterial color="#8a1030" roughness={0.5} sheen={1} sheenColor="#d04a68" />
      </instancedMesh>
      <instancedMesh ref={flecks} args={[undefined, undefined, 70]}>
        <circleGeometry args={[1, 5]} />
        <meshStandardMaterial color="#e6c06a" metalness={1} roughness={0.2} side={THREE.DoubleSide} />
      </instancedMesh>
    </group>
  )
}

function Lights({ shadowMap }: { shadowMap: number }) {
  const key = useRef<THREE.SpotLight>(null)
  const rim = useRef<THREE.PointLight>(null)
  const candle = useRef<THREE.PointLight>(null)
  const amb = useRef<THREE.AmbientLight>(null)
  const fill = useRef<THREE.PointLight>(null)
  const target = useMemo(() => {
    const o = new THREE.Object3D()
    o.position.set(0, 1.2, 0)
    return o
  }, [])
  useFrame(({ clock }) => {
    const r = rig.reveal
    if (key.current) key.current.intensity = 70 * r
    if (rim.current) rim.current.intensity = 14 * r
    if (fill.current) fill.current.intensity = 5 * r
    if (amb.current) amb.current.intensity = 0.06 + 0.12 * r * (0.4 + 0.6 * rig.candleLight)
    if (candle.current) {
      const t = clock.elapsedTime
      const f = 1 + Math.sin(t * 13) * 0.08 + Math.sin(t * 31.7) * 0.05 + Math.sin(t * 7.3) * 0.06
      candle.current.intensity = 9 * rig.candleLight * f
    }
  })
  return (
    <>
      <primitive object={target} />
      <ambientLight ref={amb} color="#3a2230" />
      <spotLight
        ref={key}
        position={[-3.2, 7.5, 4.2]}
        angle={0.32}
        penumbra={0.9}
        color="#ffd9b0"
        decay={1.6}
        distance={0}
        castShadow
        shadow-mapSize={[shadowMap, shadowMap]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.03}
        shadow-radius={5}
        target={target}
      />
      <pointLight ref={rim} position={[3.6, 3.2, -3.4]} color="#7a62b3" decay={2} distance={14} />
      <pointLight ref={fill} position={[2.6, 1.0, 3.2]} color="#c86a7a" decay={2} distance={9} />
      <pointLight ref={candle} position={[0, CAKE_TOP + STAND_H + 0.7, 0]} color="#ff9a45" decay={2} distance={7} />
    </>
  )
}

export function CakeScene3D({ quality }: { quality: Quality }) {
    return (
    <>
      <color attach="background" args={['#050206']} />
      <fog attach="fog" args={['#050206', 7, 22]} />
      <Lights shadowMap={quality.shadowMap} />
      <Table reflect={quality.reflect} />
      <Dressing />
      <Cake />
      <LightShaft from={[-3.2, 7.5, 4.2]} to={[0, 1.2, 0]} radius={2.2} color="#ffd7a8" intensity={0.16} live={() => rig.reveal} />
      <Particles kind="smoke" max={420} />
      <Particles kind="ember" max={160} />
      <Sparkles count={Math.round(70 * quality.particles)} scale={[9, 5, 9]} position={[0, 2.4, 0]} size={2.2} speed={0.12} opacity={0.5} color="#e8cf9a" noise={0.6} />
    </>
  )
}
