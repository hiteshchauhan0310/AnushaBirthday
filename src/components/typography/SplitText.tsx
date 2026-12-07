import { useLayoutEffect, useMemo, useRef } from 'react'
import { animate, stagger } from 'animejs'
import { prefersReducedMotion } from '../../utils/env'

interface Props {
  text: string
  as?: 'h1' | 'h2' | 'h3' | 'p' | 'span' | 'div'
  className?: string
  mode?: 'char' | 'word'
  /** ms before the first glyph */
  delay?: number
  /** ms between glyphs */
  step?: number
  duration?: number
  /** blur resolves as it lands, a quick "focus pull" */
  focusPull?: boolean
  onDone?: () => void
}

/**
 * Staggered typographic reveal (Anime.js). Animates only transform + opacity.
 * The whole string stays in an aria-label so screen readers read it once.
 */
export function SplitText({ text, as = 'span', className, mode = 'char', delay = 0, step, duration = 1100, focusPull, onDone }: Props) {
  const root = useRef<HTMLElement>(null)
  const parts = useMemo(() => {
    const words = text.split(' ')
    return words.map(w => (mode === 'char' ? Array.from(w) : [w]))
  }, [text, mode])
  const Tag = as as 'span'

  useLayoutEffect(() => {
    const el = root.current
    if (!el) return
    const glyphs = el.querySelectorAll<HTMLElement>('[data-g]')
    if (prefersReducedMotion()) {
      glyphs.forEach(g => { g.style.opacity = '1'; g.style.transform = 'none' })
      onDone?.()
      return
    }
    const anim = animate(glyphs, {
      opacity: [0, 1],
      translateY: ['0.55em', '0em'],
      ...(focusPull ? { filter: ['blur(10px)', 'blur(0px)'] } : {}),
      duration,
      delay: stagger(step ?? (mode === 'char' ? 34 : 120), { start: delay }),
      ease: 'outExpo',
      onComplete: () => onDone?.(),
    })
    return () => {
      anim.cancel()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text])

  return (
    <Tag ref={root as never} className={className} aria-label={text}>
      {parts.map((chars, wi) => (
        <span key={wi} aria-hidden className="split-word">
          {chars.map((c, ci) => (
            <span key={ci} data-g className="split-glyph" style={{ opacity: 0 }}>
              {c}
            </span>
          ))}
          {wi < parts.length - 1 ? ' ' : ''}
        </span>
      ))}
    </Tag>
  )
}
