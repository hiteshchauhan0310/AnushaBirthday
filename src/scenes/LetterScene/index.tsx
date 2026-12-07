import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { ANUSHA_BIRTHDAY_LETTER, LETTER_SIGNATURE, siteConfig } from '../../data/siteConfig'
import { anchorOf } from '../../data/chapters'
import { SplitText } from '../../components/typography/SplitText'
import { audio } from '../../components/audio/AudioManager'
import { prefersReducedMotion } from '../../utils/env'
import { useBackdropSet, useBackdropGroup } from '../../hooks/useBackdropSet'

gsap.registerPlugin(ScrollTrigger)

type Status = 'idle' | 'opening' | 'reading'

export default function LetterScene() {
  const root = useRef<HTMLElement>(null)
  const env = useRef<HTMLDivElement>(null)
  const flap = useRef<HTMLDivElement>(null)
  const seal = useRef<HTMLButtonElement>(null)
  const sheet = useRef<HTMLDivElement>(null)
  const paper = useRef<HTMLDivElement>(null)
  const creases = useRef<HTMLDivElement>(null)
  const tl = useRef<gsap.core.Timeline | null>(null)
  const [status, setStatus] = useState<Status>('idle')
  const [run, setRun] = useState(0)
  const started = useRef(false)
  useBackdropSet(root, 'letter')

  const reset = useCallback(() => {
    tl.current?.kill()
    gsap.set(env.current, { opacity: 0, y: 70, rotateX: 18, scale: 1, display: 'block', transformPerspective: 1200 })
    gsap.set(flap.current, { rotateX: 0, zIndex: 4 })
    gsap.set(seal.current, { scale: 1, opacity: 1 })
    gsap.set(sheet.current, { yPercent: 0 })
    gsap.set(paper.current, { opacity: 0, display: 'none' })
  }, [])

  useLayoutEffect(() => {
    reset()
    return () => { tl.current?.kill() }
  }, [reset])

  const open = useCallback(() => {
    if (status !== 'idle') return
    setStatus('opening')
    audio.sfx('chime')
    const reduced = prefersReducedMotion()
    const k = reduced ? 0.01 : 1
    const t = gsap.timeline({ onComplete: () => { setStatus('reading'); setRun(r => r + 1) } })
    tl.current = t
    t.to(env.current, { opacity: 1, y: 0, rotateX: 0, duration: 1.1 * k, ease: 'power3.out' }, 0)
    t.to(seal.current, { scale: 1.18, duration: 0.25 * k, ease: 'power2.out' }, 0.9 * k)
    t.to(seal.current, { scale: 0.2, opacity: 0, duration: 0.5 * k, ease: 'power2.in' }, 1.15 * k)
    t.to(flap.current, { rotateX: -178, duration: 1.0 * k, ease: 'power2.inOut' }, 1.2 * k)
    t.set(flap.current, { zIndex: 0 }, 1.7 * k)
    t.to(sheet.current, { yPercent: -62, duration: 1.1 * k, ease: 'power2.out' }, 2.1 * k)
    // the letter leaves the envelope and unfolds into reading size
    t.to(env.current, { y: 140, scale: 0.86, opacity: 0, duration: 1.0 * k, ease: 'power2.in' }, 3.3 * k)
    t.set(paper.current, { display: 'block' }, 3.4 * k)
    t.fromTo(
      paper.current,
      { opacity: 0, scaleY: 0.22, rotateX: -62, y: 60, transformOrigin: '50% 0%', transformPerspective: 1400 },
      { opacity: 1, scaleY: 1, rotateX: 0, y: 0, duration: 1.7 * k, ease: 'power3.out' },
      3.45 * k,
    )
    t.fromTo(creases.current, { opacity: 1 }, { opacity: 0.12, duration: 1.7 * k, ease: 'power1.out' }, 3.45 * k)
  }, [status])

  // opens by itself the first time it comes into view; the envelope stays tappable
  useEffect(() => {
    if (!root.current) return
    const st = ScrollTrigger.create({
      trigger: root.current,
      start: 'top 45%',
      end: 'bottom 30%',
      onEnter: () => { void audio.setMusic('letter') },
      onEnterBack: () => { void audio.setMusic('letter') },
      onLeave: () => { void audio.setMusic('cinematic') },
      onLeaveBack: () => { void audio.setMusic('cinematic') },
    })
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !started.current) {
        started.current = true
        window.setTimeout(() => document.getElementById('open-letter')?.click(), 900)
      }
    }, { threshold: 0.6 })
    io.observe(root.current)
    return () => { st.kill(); io.disconnect() }
  }, [])

  const replay = () => {
    setStatus('idle')
    reset()
    window.setTimeout(() => document.getElementById('open-letter')?.click(), 350)
  }

  let offset = 700
  const paras = ANUSHA_BIRTHDAY_LETTER

  return (
    <section ref={root} id={anchorOf('letter')} className="letter-scene" aria-label="The letter">
      <div className="letter-bg" aria-hidden />
      <div className="letter-stage">
        <p className="letter-intro" data-hidden={status !== 'idle'}>{siteConfig.letterScene.intro}</p>

        <div ref={env} className="envelope" aria-hidden={status === 'reading'}>
          <div className="env-back" />
          <div ref={sheet} className="env-sheet" />
          <div className="env-front" />
          <div ref={flap} className="env-flap" />
          <button ref={seal} id="open-letter" className="env-seal" onClick={open} aria-label={siteConfig.letterScene.openLabel}>
            <span>A</span>
          </button>
        </div>

        <button className="btn btn-ghost letter-open" data-hidden={status !== 'idle'} onClick={open}>
          {siteConfig.letterScene.openLabel}
        </button>

        <div ref={paper} className="paper" role="article" aria-label="Letter to Anusha">
          <div ref={creases} className="paper-creases" aria-hidden />
          <div className="paper-body">
            {status === 'reading' &&
              paras.map((p, i) => {
                const words = p.split(' ').length
                const delay = offset
                offset += words * 95 + 650
                return (
                  <p key={`${run}-${i}`} className={i === 0 ? 'letter-greeting' : 'letter-p'}>
                    <SplitText text={p} mode="word" step={95} delay={delay} duration={900} />
                  </p>
                )
              })}
            {status === 'reading' && (
              <p className="letter-sign" key={`sig-${run}`}>
                <SplitText text={LETTER_SIGNATURE} mode="word" step={140} delay={offset + 200} duration={1400} />
              </p>
            )}
          </div>
        </div>

        {status === 'reading' && (
          <button className="btn btn-quiet letter-replay" onClick={replay}>
            <span>{siteConfig.letterScene.replayLabel}</span>
            <i aria-hidden />
          </button>
        )}
      </div>
    </section>
  )
}
