import { Suspense, useMemo, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { PerformanceMonitor } from '@react-three/drei'
import * as THREE from 'three'
import { CameraRig } from '../../components/3d/CameraRig'
import { PostFX } from '../../components/3d/PostFX'
import { CakeScene3D } from '../../components/3d/CakeScene3D'
import { DarknessScene3D } from '../../components/3d/DarknessScene3D'
import { TheatreScene3D } from '../../components/3d/TheatreScene3D'
import { getQuality } from '../../utils/env'
import type { Phase } from '../../utils/store'

/**
 * One persistent WebGL canvas for acts 1 to 3. Each act mounts only its own
 * scene, so the previous act's geometry, textures and materials are disposed
 * by React Three Fiber as soon as it leaves.
 */
export default function IntroCanvas({ phase }: { phase: Phase }) {
  const base = useMemo(() => getQuality(), [])
  // if the device cannot hold ~40fps, drop to the lightest settings automatically
  const [low, setLow] = useState(false)
  const quality = useMemo(() => (low ? { ...base, dpr: [1, 1] as [number, number], bloom: false, shadowMap: 512, particles: 0.3 } : base), [base, low])
  return (
    <Canvas
      shadows
      dpr={quality.dpr}
      camera={{ fov: 38, near: 0.1, far: 240, position: [0, 2.6, 10.5] }}
      gl={{ antialias: false, powerPreference: 'high-performance', toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.05 }}
      style={{ position: 'absolute', inset: 0 }}
      aria-hidden
    >
      <PerformanceMonitor bounds={() => [32, 60]} onDecline={() => setLow(true)} flipflops={2} />
      <CameraRig />
      <Suspense fallback={null}>
        {phase === 'cake' && <CakeScene3D quality={quality} />}
        {phase === 'darkness' && <DarknessScene3D quality={quality} />}
        {(phase === 'theatre' || phase === 'scroll') && <TheatreScene3D quality={quality} />}
      </Suspense>
      {quality.bloom && <PostFX
        quality={quality}
        bloom={phase === 'darkness' ? 1.3 : phase === 'theatre' || phase === 'scroll' ? 0.55 : 0.9}
        dof={phase === 'cake'}
        focus={6.2}
        vignette={0.7}
      />}
    </Canvas>
  )
}
