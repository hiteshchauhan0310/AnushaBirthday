import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { rig } from '../../utils/rig'

interface Props {
  side: 1 | -1
  segs: [number, number]
  width?: number
  height?: number
}

const BASE = new THREE.Color('#9a1f3d')
const GOLD = new THREE.Color('#e0b765')

/**
 * Real 3D velvet curtain: a displaced grid whose folds are sinusoidal in
 * *material* space, so when the cloth gathers toward the wings the pleats
 * deepen and bunch naturally. Fold valleys are darkened via vertex colour
 * for contact-shadow depth; the leading edge carries a gold braid.
 */
export function Curtain({ side, segs: [nx, ny], width = 5.7, height = 7.7 }: Props) {
  const geo = useRef<THREE.BufferGeometry>(null)
  const last = useRef(-1)
  const { index, uv, positions, colors } = useMemo(() => {
    const verts = (nx + 1) * (ny + 1)
    const positions = new Float32Array(verts * 3)
    const colors = new Float32Array(verts * 3)
    const uv = new Float32Array(verts * 2)
    for (let j = 0; j <= ny; j++)
      for (let i = 0; i <= nx; i++) {
        const k = j * (nx + 1) + i
        uv[k * 2] = i / nx
        uv[k * 2 + 1] = j / ny
      }
    const index: number[] = []
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++) {
        const a = j * (nx + 1) + i
        const b = a + 1
        const c = a + nx + 1
        const d = c + 1
        if (side === 1) index.push(a, c, b, b, c, d)
        else index.push(a, b, c, b, d, c)
      }
    return { index, uv, positions, colors }
  }, [nx, ny, side])

  const FOLDS = 15
  const gather = width * 0.13

  const update = (o: number) => {
    const g = geo.current
    if (!g) return
    const amp = 0.09 + 0.36 * Math.pow(o, 0.75)
    const col = new THREE.Color()
    for (let j = 0; j <= ny; j++) {
      const v = j / ny
      const ov = Math.min(1, o * (0.9 + 0.14 * v))
      for (let i = 0; i <= nx; i++) {
        const u = i / nx
        const k = j * (nx + 1) + i
        const x = side * (ov * (width - gather) * (1 - u) + u * width)
        const y = 0.02 + v * height
        const phase = FOLDS * u * Math.PI * 2 + Math.sin(v * 2.4 + u * 3) * 0.25
        const wave = Math.sin(phase) + 0.22 * Math.sin(phase * 2.31 + 1.3)
        const taper = 0.7 + 0.3 * (1 - v) // pleats a little deeper near the floor
        const z = amp * taper * wave * 0.5 + 0.18 * o * Math.sin(Math.PI * u) * (1 - v) * 0.5
        positions[k * 3] = x
        positions[k * 3 + 1] = y
        positions[k * 3 + 2] = z
        const valley = 0.5 + 0.5 * Math.sin(phase + Math.PI / 2) // 1 at crest, 0 in valley
        const shade = 0.32 + 0.68 * Math.pow(valley, 0.8)
        const topShade = 0.78 + 0.22 * v
        const edge = u < 0.022 ? 1 - u / 0.022 : 0
        col.copy(BASE).multiplyScalar(shade * topShade).lerp(GOLD.clone().multiplyScalar(0.4 + 0.6 * shade), edge * 0.85)
        colors[k * 3] = col.r
        colors[k * 3 + 1] = col.g
        colors[k * 3 + 2] = col.b
      }
    }
    g.attributes.position.needsUpdate = true
    g.attributes.color.needsUpdate = true
    g.computeVertexNormals()
    g.computeBoundingSphere()
  }

  useEffect(() => {
    last.current = -1
    update(rig.curtain)
    return () => geo.current?.dispose()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nx, ny])

  useFrame(() => {
    if (Math.abs(rig.curtain - last.current) > 0.0004) {
      last.current = rig.curtain
      update(rig.curtain)
    }
  })

  return (
    <mesh castShadow receiveShadow frustumCulled={false}>
      <bufferGeometry ref={geo}>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        <bufferAttribute attach="attributes-color" args={[colors, 3]} />
        <bufferAttribute attach="attributes-uv" args={[uv, 2]} />
        <bufferAttribute attach="index" args={[new Uint32Array(index), 1]} />
      </bufferGeometry>
      <meshPhysicalMaterial
        vertexColors
        roughness={0.82}
        metalness={0}
        sheen={0.6}
        sheenColor={new THREE.Color('#a02a48')}
        sheenRoughness={0.5}
        side={THREE.DoubleSide}
      />
    </mesh>
  )
}

/** Static scalloped pelmet across the top with a gold fringe. */
export function Valance({ width = 12.4 }: { width?: number }) {
  const geo = useMemo(() => {
    const nx = 160
    const ny = 14
    const g = new THREE.PlaneGeometry(width, 1.6, nx, ny)
    const pos = g.attributes.position as THREE.BufferAttribute
    const colors = new Float32Array(pos.count * 3)
    const col = new THREE.Color()
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i)
      const y = pos.getY(i) // -0.8..0.8
      const t = (y + 0.8) / 1.6 // 0 bottom, 1 top
      const scallop = Math.abs(Math.sin((x / width) * Math.PI * 7))
      const drop = (1 - t) * (0.1 + 0.5 * scallop)
      pos.setY(i, y - drop)
      const phase = (x / width) * Math.PI * 2 * 28
      const z = 0.05 * Math.sin(phase) + (1 - t) * 0.2 * scallop
      pos.setZ(i, z)
      const valley = 0.5 + 0.5 * Math.sin(phase + Math.PI / 2)
      col.set('#6e1229').multiplyScalar(0.3 + 0.55 * valley)
      const fringe = t < 0.1 ? 1 - t / 0.1 : 0
      col.lerp(new THREE.Color('#e0b765').multiplyScalar(0.38), fringe * 0.9)
      colors[i * 3] = col.r
      colors[i * 3 + 1] = col.g
      colors[i * 3 + 2] = col.b
    }
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3))
    g.computeVertexNormals()
    return g
  }, [width])
  useEffect(() => () => geo.dispose(), [geo])
  return (
    <mesh geometry={geo} castShadow receiveShadow>
      <meshPhysicalMaterial vertexColors color="#5a5a5a" roughness={0.8} sheen={0.5} sheenColor={new THREE.Color('#a02a48')} side={THREE.DoubleSide} />
    </mesh>
  )
}
