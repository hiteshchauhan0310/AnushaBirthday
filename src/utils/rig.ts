/**
 * Shared mutable state read every frame by the 3D scenes.
 * GSAP tweens these plain numbers; React never re-renders for them.
 */
export const rig = {
  cam: { x: 0, y: 2.6, z: 10.5 },
  look: { x: 0, y: 1.3, z: 0 },
  fov: 38,
  /** 0..1 cake lights reveal */
  reveal: 0,
  /** per-candle flame level 0..1.2 */
  flames: [0, 0, 0, 0, 0],
  /** master scale on candle light */
  candleLight: 0,
  /** 0..1 tunnel travel */
  tunnel: 0,
  /** 0..1 distant light bloom */
  portal: 0,
  /** 0..1 curtains open */
  curtain: 0,
  /** 0..1 stage lights */
  stageLights: 0,
  /** footlights etc */
  exposure: 1,
  /** finale scroll progress 0..1 */
  finale: 0,
  mouse: { x: 0, y: 0 },
  /** extra cam parallax strength */
  parallax: 1,
  emit: [] as { kind: 'smoke' | 'ember'; x: number; y: number; z: number; n: number }[],
}

export function resetRig() {
  rig.cam = { x: 0, y: 2.6, z: 10.5 }
  rig.look = { x: 0, y: 1.3, z: 0 }
  rig.fov = 38
  rig.reveal = 0
  rig.flames = [0, 0, 0, 0, 0]
  rig.candleLight = 0
  rig.tunnel = 0
  rig.portal = 0
  rig.curtain = 0
  rig.stageLights = 0
  rig.exposure = 1
  rig.emit.length = 0
}
