import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { gsap } from 'gsap'
import { siteConfig } from '../../data/siteConfig'
import { store, useStore } from '../../utils/store'
import { hasWebGL } from '../../utils/env'
import { rig } from '../../utils/rig'
import { audio } from '../../components/audio/AudioManager'
import { startBlowDetection, type BlowSession } from '../../components/audio/blowDetector'
import { CaptionLayer } from '../../components/typography/CaptionLayer'
import { lockScroll, scrollToEl, unlockScroll } from '../../utils/scroll'
import { killExtinguish, extinguish, playCake, playDarkness, playTheatre } from './sequence'
import { anchorOf } from '../../data/chapters'

const IntroCanvas = lazy(() => import('./IntroCanvas'))

export function finishTheatreInstantly() {
  rig.curtain = 1
  rig.stageLights = 1
  rig.cam = { x: 0, y: 2.8, z: 11 * Math.min(2.6, Math.max(1, 0.95 / (window.innerWidth / window.innerHeight))) }
  rig.look = { x: 0, y: 2.5, z: -2 }
  rig.fov = 42
  store.set({ phase: 'scroll', theatreStage: 3, caption: null })
  unlockScroll()
}

export default function OpeningScene() {
  const phase = useStore(s => s.phase)
  const runId = useStore(s => s.runId)
  const caption = useStore(s => s.caption)
  const countdown = useStore(s => s.countdown)
  const prompt = useStore(s => s.promptVisible)
  const mic = useStore(s => s.mic)
  const micLevel = useStore(s => s.micLevel)
  const stage = useStore(s => s.theatreStage)
  const candlesOut = useStore(s => s.candlesOut)
  const sectionRef = useRef<HTMLElement>(null)
  const flashRef = useRef<HTMLDivElement>(null)
  const micSession = useRef<BlowSession | null>(null)
  const [canvasOn, setCanvasOn] = useState(true)
  const [webgl] = useState(() => hasWebGL())

  // free the GPU once the stage has scrolled out of view
  useEffect(() => {
    const el = sectionRef.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => setCanvasOn(e.isIntersecting), { rootMargin: '10% 0px' })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  const stopMic = useCallback(() => {
    micSession.current?.stop()
    micSession.current = null
  }, [])

  const blow = useCallback(() => {
    stopMic()
    extinguish(() => store.set({ phase: 'darkness' }))
  }, [stopMic])

  const useBreath = useCallback(async () => {
    stopMic()
    micSession.current = await startBlowDetection(blow)
  }, [blow, stopMic])

  useEffect(() => {
    if (phase === 'gate') return
    const flash = flashRef.current
    let kill: (() => void) | undefined
    if (phase === 'cake') {
      lockScroll()
      gsap.set(flash, { opacity: 0 })
      kill = playCake()
    } else if (phase === 'darkness') {
      kill = playDarkness(
        () => { gsap.to(flash, { opacity: 1, duration: 1.1, ease: 'power2.in' }) },
        () => store.set({ phase: 'theatre' }),
      )
    } else if (phase === 'theatre') {
      gsap.to(flash, { opacity: 0, duration: 2, delay: 0.25, ease: 'power2.out' })
      kill = playTheatre(() => {})
    }
    return () => {
      kill?.()
      if (phase === 'cake') killExtinguish()
    }
  }, [phase, runId])

  useEffect(() => () => stopMic(), [stopMic])

  const goOn = () => {
    store.set({ phase: 'scroll' })
    unlockScroll()
    // the film is a lazy chunk: wait until its section exists, then glide to it
    let tries = 0
    const go = () => {
      const el = document.getElementById('scene-memories')
      if (el && store.get().storyReady) scrollToEl(el)
      else if (tries++ < 100) window.setTimeout(go, 100)
    }
    window.setTimeout(go, 120)
  }

  const theatreLine = stage === 0 ? null : stage === 1 ? siteConfig.theatre.lines[0] : siteConfig.theatre.lines[1]
  const text = phase === 'cake' ? caption : phase === 'theatre' || phase === 'scroll' ? theatreLine : null
  const denied = mic === 'denied' || mic === 'unavailable'

  return (
    <section ref={sectionRef} id={anchorOf('opening')} className="opening" data-phase={phase} aria-label="Opening scene">
      {!webgl && <div className="opening-fallback" aria-hidden />}
      {webgl && canvasOn && (
        <Suspense fallback={null}>
          <IntroCanvas key={runId} phase={phase === 'gate' ? 'cake' : phase} />
        </Suspense>
      )}

      <div ref={flashRef} className="flash" aria-hidden />
      <div className="opening-seam" aria-hidden />

      <div className="opening-copy">
        <CaptionLayer text={text} size={phase === 'cake' ? 'lg' : 'lg'} />
      </div>

      {phase === 'cake' && countdown !== null && (
        <div className="countdown" key={countdown} aria-live="assertive">
          <span>{countdown}</span>
        </div>
      )}

      {phase === 'cake' && prompt && !candlesOut && (
        <>
          <button className="tap-zone" aria-label="Tap to blow out the candles" onClick={blow} />
          <div className="blow-panel" role="group" aria-label="Blow out the candles">
            <p className="blow-line">{siteConfig.candle.promptLine}</p>
            {mic === 'listening' && (
              <div className="mic-orb" style={{ ['--lvl' as string]: micLevel }} aria-live="polite">
                <i />
                <span>Listening. Blow gently towards your screen.</span>
              </div>
            )}
            {mic === 'asking' && <p className="blow-note">Waiting for your permission…</p>}
            {denied && (
              <p className="blow-note">
                {mic === 'denied' ? 'No microphone, no problem.' : 'This device has no microphone available.'}
              </p>
            )}
            <div className="blow-actions">
              {!denied && mic !== 'listening' && mic !== 'asking' && (
                <button className="btn btn-primary" onClick={useBreath}>
                  Use your breath
                </button>
              )}
              <button className={denied ? 'btn btn-primary' : 'btn btn-ghost'} onClick={blow}>
                {denied ? 'Blow the candles' : 'Tap to blow'}
              </button>
            </div>
          </div>
        </>
      )}

      {(phase === 'theatre' || phase === 'scroll') && stage === 3 && (
        <div className="continue-wrap">
          <button className="btn btn-quiet" onClick={goOn}>
            <span>{siteConfig.theatre.continueLabel}</span>
            <i aria-hidden />
          </button>
        </div>
      )}

      {phase !== 'gate' && phase !== 'scroll' && (
        <button className="skip" onClick={() => { killExtinguish(); stopMic(); finishTheatreInstantly(); goOn() }}>
          Skip intro
        </button>
      )}
    </section>
  )
}
