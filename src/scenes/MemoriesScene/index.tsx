import { useLayoutEffect, useMemo, useRef } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { memories, memoryChapters } from '../../data/memories'
import { anchorOf } from '../../data/chapters'
import { MemoryFrame, type Variant } from './MemoryFrame'
import { MemoryViewer } from './MemoryViewer'
import { prefersReducedMotion } from '../../utils/env'
import { useBackdropSet, useBackdropGroup } from '../../hooks/useBackdropSet'
import type { Memory } from '../../types'

gsap.registerPlugin(ScrollTrigger)

const portraitCycle: Variant[] = ['left', 'right', 'center', 'right', 'left']

type Item = { kind: 'single'; memory: Memory; variant: Variant } | { kind: 'triptych'; memories: [Memory, Memory, Memory] }

const isPortraitPhoto = (m?: Memory) => !!m && !!m.image && m.aspect < 0.9

/** Turns the first run of three portrait photos in a chapter into a layered triptych; everything else stays a single frame. */
function layoutFor(list: Memory[]): Item[] {
  const out: Item[] = []
  let p = 0
  let usedTriptych = false
  for (let i = 0; i < list.length; i++) {
    const m = list[i]
    if (!usedTriptych && isPortraitPhoto(m) && isPortraitPhoto(list[i + 1]) && isPortraitPhoto(list[i + 2])) {
      out.push({ kind: 'triptych', memories: [m, list[i + 1], list[i + 2]] })
      usedTriptych = true
      i += 2
      continue
    }
    out.push({ kind: 'single', memory: m, variant: (m.aspect > 1.1 ? 'wide' : portraitCycle[p++ % portraitCycle.length]) as Variant })
  }
  return out
}

export default function MemoriesScene() {
  const root = useRef<HTMLElement>(null)
  const groups = useMemo(
    () => memoryChapters.map((c, i) => ({ ...c, tone: i % 5, items: layoutFor(memories.filter(m => m.chapter === c.category).sort((a, b) => a.order - b.order)) })).filter(g => g.items.length),
    [],
  )

  useBackdropGroup(root, '.chapter')

  useLayoutEffect(() => {
    if (prefersReducedMotion() || !root.current) return
    const mm = gsap.matchMedia()
    const ctx = gsap.context(() => {
      mm.add('(min-width: 0px)', () => {
        // Chapter title cards: pinned for a beat while the heading resolves into focus.
        gsap.utils.toArray<HTMLElement>('.chapter-title').forEach(el => {
          const h = el.querySelector('.ct-heading')
          const line = el.querySelector('.ct-line')
          const rule = el.querySelector('.ct-rule')
          const tl = gsap.timeline({
            scrollTrigger: { trigger: el, start: 'top top', end: '+=70%', pin: true, scrub: 0.3, anticipatePin: 1 },
          })
          tl.fromTo(h, { opacity: 0, scale: 0.9, yPercent: 8 }, { opacity: 1, scale: 1, yPercent: 0, ease: 'power2.out', duration: 0.5 })
            .fromTo(rule, { scaleX: 0 }, { scaleX: 1, ease: 'none', duration: 0.5 }, '<0.1')
            .fromTo(line, { opacity: 0, y: 24 }, { opacity: 1, y: 0, ease: 'power2.out', duration: 0.4 }, '<0.2')
            // recede, never blank: the next frames are already arriving underneath
            .to([h, line, rule], { opacity: 0.12, yPercent: -10, ease: 'power1.in', duration: 0.5 }, '+=0.25')
        })

        gsap.utils.toArray<HTMLElement>('.frame').forEach(fr => {
          const depth = fr.dataset.depth
          const speed = depth === undefined ? 1 : [0.6, 1.5, 1][Number(depth)]
          const media = fr.querySelector('.frame-media')
          const par = fr.querySelector('.frame-parallax')
          const cap = fr.querySelector('.frame-caption')
          // perspective entrance: the frame rises out of the dark and settles square to the camera
          gsap.fromTo(
            media,
            { opacity: 0, y: 110, rotateX: 13, scale: 0.93, transformPerspective: 1100, transformOrigin: '50% 100%' },
            { opacity: 1, y: 0, rotateX: 0, scale: 1, ease: 'none', scrollTrigger: { trigger: fr, start: 'top 94%', end: 'top 48%', scrub: 0.25 } },
          )
          // selective focus: frames leaving the centre of attention quieten down.
          // A dark veil's opacity is scrubbed (compositor only); filters would repaint every frame.
          const veil = fr.querySelector('.frame-veil')
          if (veil) gsap.fromTo(veil, { opacity: 0 }, { opacity: 0.66, ease: 'none', scrollTrigger: { trigger: fr, start: 'bottom 38%', end: 'bottom -5%', scrub: true } })
          if (par) gsap.fromTo(par, { yPercent: -7 * speed }, { yPercent: 7 * speed, ease: 'none', scrollTrigger: { trigger: fr, start: 'top bottom', end: 'bottom top', scrub: true } })
          if (cap) gsap.fromTo(cap, { opacity: 0, y: 36 }, { opacity: 1, y: 0, ease: 'power2.out', scrollTrigger: { trigger: fr, start: 'top 62%', end: 'top 34%', scrub: 0.25 } })
        })
      })
    }, root)
    return () => {
      mm.revert()
      ctx.revert()
    }
  }, [groups])

  return (
    <section ref={root} id={anchorOf('memories')} className="memories" aria-label="The memory film">
      {groups.map(g => (
        <div key={g.category} className="chapter" data-tone={g.tone} data-bgset={g.category}>
          <header className="chapter-title">
            <div className="ct-inner">
              <h2 className="ct-heading">{g.heading}</h2>
              <span className="ct-rule" aria-hidden />
              <p className="ct-line">{g.line}</p>
            </div>
          </header>
          <div className="chapter-frames">
            {g.items.map(it =>
              it.kind === 'single' ? (
                <MemoryFrame key={it.memory.id} memory={it.memory} variant={it.variant} />
              ) : (
                <div key={it.memories[0].id} className="triptych">
                  {it.memories.map((m, i) => (
                    <MemoryFrame key={m.id} memory={m} variant="tri" depth={i} />
                  ))}
                </div>
              ),
            )}
          </div>
        </div>
      ))}
      <MemoryViewer />
    </section>
  )
}
