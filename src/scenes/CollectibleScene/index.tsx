import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { CaretLeft, CaretRight, X } from '@phosphor-icons/react'
import { cards } from '../../data/memories'
import { memoryById } from '../../data/memories'
import { siteConfig } from '../../data/siteConfig'
import { anchorOf } from '../../data/chapters'
import { Card } from '../../components/cards/Card'
import { prefersReducedMotion } from '../../utils/env'
import { getLenis } from '../../utils/scroll'
import { store, useStore } from '../../utils/store'
import { useBackdropSet, useBackdropGroup } from '../../hooks/useBackdropSet'

gsap.registerPlugin(ScrollTrigger)

const deck = cards
  .map(c => ({ config: c, memory: memoryById(c.memoryId)! }))
  .filter(c => c.memory)

export default function CollectibleScene() {
  const wrap = useRef<HTMLElement>(null)
  const track = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState<number | null>(null)
  const phase = useStore(s => s.phase)
  useBackdropSet(wrap, 'cards')

  // Desktop: pinned horizontal pan. Touch devices keep native scroll-snap swiping.
  useLayoutEffect(() => {
    if (!wrap.current || !track.current) return
    const mm = gsap.matchMedia()
    mm.add('(min-width: 1024px) and (hover: hover) and (prefers-reduced-motion: no-preference)', () => {
      const t = track.current!
      const distance = () => Math.max(0, t.scrollWidth - window.innerWidth)
      gsap.to(t, {
        x: () => -distance(),
        ease: 'none',
        scrollTrigger: { trigger: wrap.current, start: 'top top', end: () => `+=${distance()}`, pin: true, scrub: 0.3, invalidateOnRefresh: true, anticipatePin: 1 },
      })
      // cards drift on slightly different planes for depth
      gsap.utils.toArray<HTMLElement>('.deck-item').forEach((el, i) => {
        gsap.fromTo(el, { yPercent: i % 2 ? 5 : -5 }, { yPercent: i % 2 ? -5 : 5, ease: 'none', scrollTrigger: { trigger: wrap.current, start: 'top top', end: () => `+=${distance()}`, scrub: true } })
      })
    })
    return () => mm.revert()
  }, [])

  useEffect(() => {
    if (open === null) return
    getLenis()?.stop()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(null)
      if (e.key === 'ArrowRight') setOpen(o => (o === null ? o : (o + 1) % deck.length))
      if (e.key === 'ArrowLeft') setOpen(o => (o === null ? o : (o - 1 + deck.length) % deck.length))
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      if (store.get().phase === 'scroll') getLenis()?.start()
    }
  }, [open])
  void phase

  return (
    <section ref={wrap} id={anchorOf('cards')} className="cards-scene" aria-label="The collection">
      <div className="cards-head">
        <h2>{siteConfig.cardsScene.heading}</h2>
        <p>{siteConfig.cardsScene.sub}</p>
      </div>
      <div ref={track} className="deck" role="list">
        {deck.map((c, i) => (
          <div key={c.config.memoryId} className="deck-item" role="listitem" style={{ ['--i' as string]: i }}>
            <Card config={c.config} memory={c.memory} index={i} total={deck.length} onInspect={() => setOpen(i)} />
          </div>
        ))}
      </div>

      {open !== null && (
        <div className="card-modal" role="dialog" aria-modal="true" aria-label="Card, enlarged">
          <button className="viewer-backdrop" aria-label="Close" onClick={() => setOpen(null)} tabIndex={-1} />
          <div className="card-modal-stage" key={open}>
            <Card config={deck[open].config} memory={deck[open].memory} index={open} total={deck.length} size="xl" />
            <p className="card-modal-hint">Move your cursor to tilt it. Tap the card to turn it over.</p>
          </div>
          <button className="viewer-close" onClick={() => setOpen(null)} aria-label="Close"><X size={20} weight="light" /></button>
          <button className="viewer-nav prev" onClick={() => setOpen((open - 1 + deck.length) % deck.length)} aria-label="Previous card"><CaretLeft size={22} weight="light" /></button>
          <button className="viewer-nav next" onClick={() => setOpen((open + 1) % deck.length)} aria-label="Next card"><CaretRight size={22} weight="light" /></button>
        </div>
      )}
    </section>
  )
}
