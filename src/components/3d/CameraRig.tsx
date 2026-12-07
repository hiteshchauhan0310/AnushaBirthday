import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { rig } from '../../utils/rig'
import { useEffect } from 'react'

const target = new THREE.Vector3()
const lookCur = new THREE.Vector3()

/** Applies rig.cam / rig.look each frame, plus a subtle pointer/gyro parallax. */
export function CameraRig() {
  const camera = useThree(s => s.camera) as THREE.PerspectiveCamera
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      rig.mouse.x = (e.clientX / window.innerWidth) * 2 - 1
      rig.mouse.y = (e.clientY / window.innerHeight) * 2 - 1
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    return () => window.removeEventListener('pointermove', onMove)
  }, [])
  useFrame(() => {
    const px = rig.mouse.x * 0.28 * rig.parallax
    const py = -rig.mouse.y * 0.14 * rig.parallax
    target.set(rig.cam.x + px, rig.cam.y + py, rig.cam.z)
    camera.position.lerp(target, 0.14)
    lookCur.lerp(target.set(rig.look.x, rig.look.y, rig.look.z), 0.2)
    camera.lookAt(lookCur)
    if (Math.abs(camera.fov - rig.fov) > 0.01) {
      camera.fov += (rig.fov - camera.fov) * 0.1
      camera.updateProjectionMatrix()
    }
  })
  return null
}
