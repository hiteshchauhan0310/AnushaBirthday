import { gsap } from 'gsap'
import { rig, resetRig } from '../../utils/rig'
import { store } from '../../utils/store'
import { siteConfig } from '../../data/siteConfig'
import { audio } from '../../components/audio/AudioManager'
import { candleWorld, CANDLE_HEIGHTS } from '../../components/3d/cakeLayout'
import { prefersReducedMotion } from '../../utils/env'

/**
 * The choreography of acts 1 to 3. Every function returns a kill() so React
 * effects can cancel mid-flight (replay, unmount, skip) without leaks.
 * GSAP tweens only plain numbers on `rig`; React Three Fiber reads them per frame.
 */

const sp = () => (prefersReducedMotion() ? 0.45 : 1) * siteConfig.durations.speed
/** Pulls the camera back on portrait screens so the subject still fits the frame. */
const fit = (cap: number) => Math.min(cap, Math.max(1, 0.95 / (window.innerWidth / window.innerHeight)))
const d = (s: number) => s * sp()
let extinguishTl: gsap.core.Timeline | null = null

function setCaption(text: string | null) {
  store.set({ caption: text, captionKey: store.get().captionKey + 1 })
}

export function playCake() {
  resetRig()
  const kc = fit(2.1)
  rig.cam = { x: 0.6, y: 3.3, z: 11.4 * kc }
  rig.look = { x: 0, y: 1.6, z: 0 }
  rig.fov = 36
  store.set({ candlesOut: false, countdown: null, promptVisible: false, caption: null, mic: 'idle', micLevel: 0 })
  const D = siteConfig.durations
  const tl = gsap.timeline()
  // emerge from darkness
  tl.to(rig, { reveal: 1, duration: d(D.cakeReveal), ease: 'power2.out' }, d(0.5))
  // slow, deliberate dolly toward the cake: wide shot to a close-up
  tl.to(rig.cam, { x: 0, y: 2.8 + (kc - 1) * 0.6, z: 7.6 * kc, duration: d(D.cameraDolly), ease: 'power2.inOut' }, d(0.3))
  tl.to(rig.look, { y: 1.75 + (kc - 1) * 0.55, duration: d(D.cameraDolly), ease: 'power2.inOut' }, d(0.3))
  tl.to(rig, { fov: 33, duration: d(D.cameraDolly), ease: 'power1.inOut' }, d(0.3))
  // candles light one by one
  const lightAt = d(2.6)
  rig.flames.forEach((_, i) => {
    tl.to(rig.flames, { [i]: 1, duration: d(0.7), ease: 'power2.out' }, lightAt + i * d(0.34))
  })
  tl.to(rig, { candleLight: 1, duration: d(2), ease: 'power1.out' }, lightAt)
  // words
  tl.call(() => setCaption(siteConfig.candle.lines[0]), [], d(2.0))
  tl.call(() => setCaption(null), [], d(2.0 + D.captionHold))
  tl.call(() => setCaption(siteConfig.candle.lines[1]), [], d(2.0 + D.captionHold + 0.9))
  tl.call(() => setCaption(null), [], d(2.0 + D.captionHold * 2 + 0.9))
  // countdown
  const cd = d(2.0 + D.captionHold * 2 + 2.0)
  for (let n = siteConfig.candle.countdownFrom; n >= 1; n--) {
    const at = cd + (siteConfig.candle.countdownFrom - n) * d(1)
    tl.call(() => store.set({ countdown: n }), [], at)
  }
  tl.call(() => store.set({ countdown: null, promptVisible: true }), [], cd + siteConfig.candle.countdownFrom * d(1))
  return () => {
    tl.kill()
  }
}

/** Candles go out: flicker, smoke, embers, then the room falls dark. Idempotent. */
export function extinguish(onDone: () => void) {
  if (store.get().candlesOut) return
  store.set({ candlesOut: true, promptVisible: false, countdown: null, caption: null })
  audio.sfx('whoosh')
  const tl = gsap.timeline({ onComplete: onDone })
  extinguishTl = tl
  rig.flames.forEach((_, i) => {
    const start = i * 0.1
    const f = { v: rig.flames[i] }
    tl.to(f, {
      keyframes: [{ v: 0.45, duration: 0.1 }, { v: 1.15, duration: 0.09 }, { v: 0.3, duration: 0.1 }, { v: 0.8, duration: 0.08 }, { v: 0.12, duration: 0.14 }, { v: 0, duration: 0.18 }],
      ease: 'none',
      onUpdate: () => { rig.flames[i] = f.v },
    }, start)
    const [cx, cy, cz] = candleWorld(i)
    const tipY = cy + CANDLE_HEIGHTS[i] + 0.08
    const outAt = start + 0.69
    tl.call(() => rig.emit.push({ kind: 'ember', x: cx, y: tipY, z: cz, n: 14 }), [], outAt)
    for (let k = 0; k < 24; k++) {
      tl.call(() => rig.emit.push({ kind: 'smoke', x: cx, y: tipY, z: cz, n: 2 }), [], outAt + k * 0.09)
    }
  })
  tl.to(rig, { candleLight: 0, duration: 0.9, ease: 'power2.out' }, 0.55)
  // the key light dies slowly; the room darkens around the smoke
  tl.to(rig, { reveal: 0.0, duration: 3.1, ease: 'power1.inOut' }, 1.0)
  tl.to(rig.cam, { z: rig.cam.z - 0.6, y: rig.cam.y + 0.15, duration: 4, ease: 'power1.out' }, 0)
  return () => {
    tl.kill()
    extinguishTl = null
  }
}

export function playDarkness(onFlashStart: () => void, onDone: () => void) {
  resetRig()
  rig.cam = { x: 0, y: 1.3, z: 7 }
  rig.look = { x: 0, y: 1.3, z: -40 }
  rig.fov = 55
  rig.parallax = 0.5
  const T = d(siteConfig.durations.darknessFlight)
  const tl = gsap.timeline()
  tl.to(rig.cam, { z: -84, duration: T, ease: 'power2.in' }, 0)
  tl.to(rig.look, { z: -140, duration: T, ease: 'power2.in' }, 0)
  tl.to(rig, { portal: 1, duration: T, ease: 'power2.in' }, 0)
  tl.to(rig, { fov: 70, duration: T, ease: 'power3.in' }, 0)
  tl.call(onFlashStart, [], T - d(1.1))
  tl.call(onDone, [], T)
  return () => {
    tl.kill()
    rig.parallax = 1
  }
}

export function playTheatre(onContinueReady: () => void) {
  resetRig()
  const kt = fit(2.6)
  rig.cam = { x: 0, y: 3.3, z: 14 * kt }
  rig.look = { x: 0, y: 3.0, z: 0 }
  rig.fov = 42
  rig.stageLights = 0.22
  store.set({ theatreStage: 0, caption: null })
  const D = siteConfig.durations
  const tl = gsap.timeline()
  // curtains hang closed, lit from above, gold catching in the folds
  tl.to(rig, { stageLights: 0.45, duration: d(1.6), ease: 'power1.out' }, 0)
  tl.to(rig.cam, { z: 13.2 * kt, duration: d(D.theatreHoldBeforeOpen + 1), ease: 'power1.out' }, 0)
  const openAt = d(D.theatreHoldBeforeOpen)
  tl.to(rig, { curtain: 1, duration: d(D.curtainOpen), ease: 'power2.inOut' }, openAt)
  tl.to(rig, { stageLights: 1, duration: d(D.curtainOpen), ease: 'power1.inOut' }, openAt)
  tl.to(rig.cam, { x: 0, y: 2.8, z: 11 * kt, duration: d(D.curtainOpen + 3), ease: 'power2.inOut' }, openAt)
  tl.to(rig.look, { y: 2.5, z: -2, duration: d(D.curtainOpen + 3), ease: 'power2.inOut' }, openAt)
  tl.call(() => { store.set({ theatreStage: 1 }) }, [], openAt + d(2.4))
  tl.call(() => { store.set({ theatreStage: 2 }) }, [], openAt + d(2.4 + 4.2))
  tl.call(() => { store.set({ theatreStage: 3 }); onContinueReady() }, [], openAt + d(2.4 + 4.2 + 3.2))
  return () => { tl.kill() }
}

export function killExtinguish() {
  extinguishTl?.kill()
  extinguishTl = null
}
