import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Billboard } from '@react-three/drei'
import * as THREE from 'three'
import { rig } from '../../utils/rig'
import { softSpriteTexture } from './textures'

const vert = /* glsl */ `
varying vec2 vUv;
void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }
`
const frag = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform float uTime; uniform float uLevel; uniform float uSeed;
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
  return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y);
}
void main(){
  float h = vUv.y;
  float x = (vUv.x - 0.5) * 2.0;
  float t = uTime * 1.6 + uSeed;
  float sway = (noise(vec2(h*3.0 - t*2.0, uSeed)) - 0.5) * 0.7 * h * h;
  x += sway + sin(t*4.0 + h*6.0) * 0.06 * h;
  float body = pow(sin(3.14159 * pow(clamp(h,0.0,1.0), 0.62)), 0.85);
  float w = 0.62 * body * (1.0 - 0.25*h);
  float shape = smoothstep(w, w*0.45, abs(x));
  float core = smoothstep(w*0.5, 0.0, abs(x)) * smoothstep(0.55, 0.0, h);
  float blue = smoothstep(0.22, 0.0, h) * smoothstep(w*0.9, 0.0, abs(x));
  vec3 outer = vec3(1.0, 0.42, 0.08);
  vec3 mid = vec3(1.0, 0.78, 0.32);
  vec3 inner = vec3(1.0, 0.97, 0.82);
  vec3 col = mix(outer, mid, smoothstep(0.0, 0.7, shape));
  col = mix(col, inner, core);
  col = mix(col, vec3(0.35,0.5,1.0), blue*0.55);
  float tip = smoothstep(1.0, 0.7, h);
  float a = shape * tip * clamp(uLevel, 0.0, 1.0);
  gl_FragColor = vec4(col * (1.4 + core*1.2), a);
}
`

interface Props {
  index: number
  position: [number, number, number]
}

/** One candle flame: a shader teardrop that follows rig.flames[index]. */
export function Flame({ index, position }: Props) {
  const mat = useRef<THREE.ShaderMaterial>(null)
  const group = useRef<THREE.Group>(null)
  const uniforms = useMemo(
    () => ({ uTime: { value: 0 }, uLevel: { value: 0 }, uSeed: { value: index * 7.13 } }),
    [index],
  )
  const halo = useRef<THREE.Mesh>(null)
  const haloTex = useMemo(() => softSpriteTexture(), [])
  useEffect(() => () => haloTex.dispose(), [haloTex])
  useFrame(({ clock }) => {
    const level = rig.flames[index] ?? 0
    uniforms.uTime.value = clock.elapsedTime
    uniforms.uLevel.value = level
    if (group.current) {
      const flick = 1 + Math.sin(clock.elapsedTime * 11 + index * 2) * 0.05 + Math.sin(clock.elapsedTime * 23 + index) * 0.03
      const s = Math.max(0.001, level) * flick
      group.current.scale.set(0.85 + level * 0.15, s, 1)
      group.current.visible = level > 0.01
    }
    if (halo.current) {
      const m = halo.current.material as THREE.MeshBasicMaterial
      const t = clock.elapsedTime
      m.opacity = Math.max(0, level) * (0.2 + Math.sin(t * 9 + index) * 0.05 + Math.sin(t * 21 + index * 3) * 0.03)
      halo.current.visible = level > 0.01
    }
  })
  return (
    <group position={position}>
      <Billboard>
        <mesh ref={halo} position={[0, 0.2, -0.01]} renderOrder={2}>
          <planeGeometry args={[0.3, 0.3]} />
          <meshBasicMaterial map={haloTex} color="#ff9a3c" transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
        </mesh>
        <group ref={group} position={[0, 0.2, 0]}>
          <mesh>
            <planeGeometry args={[0.2, 0.42]} />
            <shaderMaterial
              ref={mat}
              uniforms={uniforms}
              vertexShader={vert}
              fragmentShader={frag}
              transparent
              depthWrite={false}
              blending={THREE.AdditiveBlending}
              toneMapped={false}
            />
          </mesh>
        </group>
      </Billboard>
    </group>
  )
}
