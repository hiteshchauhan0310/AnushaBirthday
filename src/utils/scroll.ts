import Lenis from 'lenis'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { prefersReducedMotion } from './env'

gsap.registerPlugin(ScrollTrigger)

let lenis: Lenis | null = null
let tick: ((t: number) => void) | null = null

/** Starts Lenis smooth scrolling, driven by GSAP's ticker so ScrollTrigger stays in sync. */
export function initScroll() {
  if (lenis) return lenis
  const reduced = prefersReducedMotion()
  lenis = new Lenis({
    lerp: reduced ? 1 : 0.11,
    smoothWheel: !reduced,
    // keep native touch scrolling: never hijack phones
    syncTouch: false,
  })
  lenis.on('scroll', ScrollTrigger.update)
  tick = (t: number) => lenis?.raf(t * 1000)
  gsap.ticker.add(tick)
  gsap.ticker.lagSmoothing(0)
  return lenis
}

export function destroyScroll() {
  if (tick) gsap.ticker.remove(tick)
  lenis?.destroy()
  lenis = null
  tick = null
}

export const getLenis = () => lenis

export function lockScroll() {
  lenis?.stop()
  document.documentElement.classList.add('is-locked')
}
export function unlockScroll() {
  lenis?.start()
  document.documentElement.classList.remove('is-locked')
}

export function scrollToEl(target: string | HTMLElement | number, opts: { immediate?: boolean; duration?: number } = {}) {
  if (lenis) lenis.scrollTo(target as never, { immediate: opts.immediate, duration: opts.duration ?? 2.2, easing: t => 1 - Math.pow(1 - t, 4), force: true })
  else if (typeof target === 'string') document.querySelector(target)?.scrollIntoView({ behavior: opts.immediate ? 'auto' : 'smooth' })
  else if (typeof target === 'number') window.scrollTo({ top: target })
  else target.scrollIntoView({ behavior: 'smooth' })
}
