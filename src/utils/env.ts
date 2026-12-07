export const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

export const isCoarse = () =>
  typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches

export function hasWebGL(): boolean {
  try {
    const c = document.createElement('canvas')
    return !!(c.getContext('webgl2') || c.getContext('webgl'))
  } catch {
    return false
  }
}

export interface Quality {
  dpr: [number, number]
  dof: boolean
  reflect: boolean
  shadows: boolean
  shadowMap: number
  particles: number
  curtainSegs: [number, number]
  bloom: boolean
}

/** One place to scale the 3D workload for phones and small laptops. */
export function getQuality(): Quality {
  const small = typeof window !== 'undefined' && (window.innerWidth < 820 || isCoarse())
  if (small) {
    return { dpr: [1, 1.25], dof: false, reflect: false, shadows: true, shadowMap: 1024, particles: 0.45, curtainSegs: [60, 32], bloom: true }
  }
  return { dpr: [1, 1.5], dof: false, reflect: false, shadows: true, shadowMap: 1024, particles: 0.8, curtainSegs: [84, 44], bloom: true }
}

export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t
