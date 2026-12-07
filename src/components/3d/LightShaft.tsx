import { useEffect, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

const vert = /* glsl */ `
varying vec2 vUv; varying vec3 vN; varying vec3 vV;
void main(){
  vUv = uv;
  vec4 mv = modelViewMatrix * vec4(position,1.0);
  vN = normalize(normalMatrix * normal);
  vV = normalize(-mv.xyz);
  gl_Position = projectionMatrix * mv;
}
`
const frag = /* glsl */ `
precision highp float;
varying vec2 vUv; varying vec3 vN; varying vec3 vV;
uniform vec3 uColor; uniform float uIntensity; uniform float uTime;
float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
void main(){
  float along = pow(clamp(1.0 - vUv.y, 0.0, 1.0), 1.25);
  float edge = pow(abs(dot(normalize(vN), normalize(vV))), 1.6);
  float dust = 0.85 + 0.15 * sin(uTime*0.4 + vUv.x*40.0 + vUv.y*9.0);
  float a = along * edge * uIntensity * dust;
  gl_FragColor = vec4(uColor * a, a);
}
`

interface Props {
  from: [number, number, number]
  to: [number, number, number]
  radius?: number
  color?: string
  intensity?: number
  /** live multiplier read each frame */
  live?: () => number
}

/** Fake volumetric light: an additive, fresnel-faded cone from a source to a target. */
export function LightShaft({ from, to, radius = 1.6, color = '#ffd9a0', intensity = 0.2, live }: Props) {
  const { quat, length, mid } = useMemo(() => {
    const a = new THREE.Vector3(...from)
    const b = new THREE.Vector3(...to)
    const dir = b.clone().sub(a)
    const length = dir.length()
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir.clone().normalize())
    return { quat: q, length, mid: a.clone().add(b).multiplyScalar(0.5) }
  }, [from, to])
  const uniforms = useMemo(
    () => ({ uColor: { value: new THREE.Color(color) }, uIntensity: { value: intensity }, uTime: { value: 0 } }),
    [color, intensity],
  )
  const geo = useMemo(() => new THREE.CylinderGeometry(0.04, radius, length, 40, 1, true), [radius, length])
  useEffect(() => () => geo.dispose(), [geo])
  useFrame(({ clock }) => {
    uniforms.uTime.value = clock.elapsedTime
    uniforms.uIntensity.value = intensity * (live ? live() : 1)
  })
  return (
    <mesh geometry={geo} position={mid} quaternion={quat} renderOrder={3}>
      <shaderMaterial
        uniforms={uniforms}
        vertexShader={vert}
        fragmentShader={frag}
        transparent
        depthWrite={false}
        side={THREE.DoubleSide}
        blending={THREE.AdditiveBlending}
        toneMapped={false}
      />
    </mesh>
  )
}
