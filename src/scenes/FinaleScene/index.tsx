import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { siteConfig } from '../../data/siteConfig'
import { anchorOf } from '../../data/chapters'
import { SplitText } from '../../components/typography/SplitText'
import { rig, resetRig } from '../../utils/rig'
import { hasWebGL, prefersReducedMotion } from '../../utils/env'
import { store } from '../../utils/store'
import { audio } from '../../components/audio/AudioManager'
import { lockScroll, scrollToEl } from '../../utils/scroll'
import { launchQueue } from '../../components/3d/Fireworks'

gsap.registerPlugin(ScrollTrigger)
const FinaleCanvas = lazy(() => import('./FinaleCanvas'))

export default function FinaleScene() {
  const root = useRef<HTMLElement>(null)
  const [near, setNear] = useState(false)
  const [stage, setStage] = useState(prefersReducedMotion() ? 3 : 0)
  const [webgl] = useState(() => hasWebGL())

  // mount the heavy canvas only when it is about to matter
  useEffect(() => {
    if (!root.current) return
    const io = new IntersectionObserver(([e]) => setNear(e.isIntersecting), { rootMargin: '60% 0px' })
    io.observe(root.current)
    return () => io.disconnect()
  }, [])

  useLayoutEffect(() => {
    if (!root.current) return
    rig.finale = prefersReducedMotion() ? 0.7 : 0
    if (prefersReducedMotion()) return
    const st = ScrollTrigger.create({
      trigger: root.current,
      start: 'top top',
      end: '+=240%',
      pin: true,
      scrub: 0.3,
      anticipatePin: 1,
      onUpdate: self => {
        rig.finale = self.progress
        const s = self.progress < 0.18 ? 0 : self.progress < 0.5 ? 1 : self.progress < 0.78 ? 2 : 3
        setStage(prev => (prev === s ? prev : s))
      },
      onEnter: () => { void audio.setMusic('cinematic') },
    })
    return () => { st.kill(); rig.finale = 0 }
  }, [])

  const replay = () => {
    audio.sfx('whoosh')
    resetRig()
    store.set({ phase: 'cake', runId: store.get().runId + 1, candlesOut: false, theatreStage: 0, activeChapter: 'opening' })
    lockScroll()
    scrollToEl(0, { immediate: true })
    void audio.setMusic('cinematic')
  }

  const touchSky = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest('button')) return
    const r = root.current!.getBoundingClientRect()
    const nx = (e.clientX - r.left) / r.width
    const ny = (e.clientY - r.top) / r.height
    launchQueue.push({ x: (nx - 0.5) * 70, y: 38 - ny * 26, z: -45 })
  }

  return (
    <section ref={root} id={anchorOf('finale')} className="finale" aria-label="The celebration" onPointerDown={touchSky}>
      <div className="finale-fallback" aria-hidden />
      {webgl && near && (
        <Suspense fallback={null}>
          <FinaleCanvas />
        </Suspense>
      )}
      <div className="finale-copy">
        {stage >= 1 && (
          <h2 className="finale-title" key="t">
            <SplitText text={siteConfig.finale.title} step={55} duration={1800} focusPull />
          </h2>
        )}
        {stage >= 2 && (
          <p className="finale-sub" key="s">
            <SplitText text={siteConfig.finale.subtitle} mode="word" step={110} duration={1400} />
          </p>
        )}
        {stage >= 3 && (
          <div className="finale-end" key="e">
            <p className="finale-closing">{siteConfig.finale.closing}</p>
            <button className="btn btn-primary" onClick={replay}>{siteConfig.finale.replayLabel}</button>
            <p className="finale-hint">Touch the sky.</p>
          </div>
        )}
      </div>
    </section>
  )
}
