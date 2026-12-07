import { useLayoutEffect, useRef } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { siteConfig } from '../../data/siteConfig'
import { prefersReducedMotion } from '../../utils/env'
import { useBackdropSet } from '../../hooks/useBackdropSet'

gsap.registerPlugin(ScrollTrigger)

/**
 * A breath between the film and the cards. One line is in focus at a time;
 * the lead line travels furthest, the others recede (Lead / Support roles).
 * Pinned and scrubbed, so the pace belongs to the reader.
 */
export default function InterludeScene() {
  const root = useRef<HTMLElement>(null)
  const lines = siteConfig.interlude.lines
  useBackdropSet(root, 'A Few More')

  useLayoutEffect(() => {
    if (!root.current || prefersReducedMotion()) return
    const ctx = gsap.context(() => {
      const els = gsap.utils.toArray<HTMLElement>('.il-line')
      gsap.set(els, { opacity: 0, y: () => window.innerHeight * 0.3 })
      const tl = gsap.timeline({ scrollTrigger: { trigger: root.current, start: 'top top', end: `+=${lines.length * 70}%`, pin: true, scrub: 0.3, anticipatePin: 1, invalidateOnRefresh: true } })
      // Lines wrap differently on phones, so offsets are measured from the real line heights.
      const gap = () => window.innerHeight * 0.05
      const lift = (j: number, i: number) => () => -els.slice(j + 1, i + 1).reduce((sum, el) => sum + el.offsetHeight + gap(), 0)
      els.forEach((el, i) => {
        // earlier lines recede first, then the next one arrives: never two lines on top of each other
        for (let j = 0; j < i; j++) tl.to(els[j], { opacity: j === i - 1 ? 0.28 : 0.12, y: lift(j, i), duration: 0.8, ease: 'power2.inOut' }, i * 1.6 - 0.3)
        tl.to(el, { opacity: 1, y: 0, duration: 1, ease: 'power3.out' }, i * 1.6 + 0.2)
      })
      tl.to({}, { duration: 0.8 })
    }, root)
    return () => ctx.revert()
  }, [lines.length])

  return (
    <section ref={root} className={`interlude${prefersReducedMotion() ? ' is-static' : ''}`} aria-label="Interlude">
      <div className="il-stack">
        {lines.map((l, i) => (
          <p key={i} className="il-line">
            {l}
          </p>
        ))}
      </div>
    </section>
  )
}

