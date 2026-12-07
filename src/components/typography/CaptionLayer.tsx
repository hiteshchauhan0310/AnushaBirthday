import { useEffect, useRef, useState } from 'react'
import { SplitText } from './SplitText'

interface Props {
  text: string | null
  className?: string
  step?: number
  size?: 'lg' | 'md'
}

/**
 * Cross-fades between lines: the outgoing line dissolves upward and softens
 * while the next one is typeset in glyph by glyph.
 */
export function CaptionLayer({ text, className = '', step = 34, size = 'lg' }: Props) {
  const [current, setCurrent] = useState<{ t: string; k: number } | null>(text ? { t: text, k: 0 } : null)
  const [leaving, setLeaving] = useState<{ t: string; k: number }[]>([])
  const key = useRef(0)
  const prev = useRef(current)

  useEffect(() => {
    const old = prev.current
    if (old && old.t !== text) {
      setLeaving(l => [...l, old])
      const k = old.k
      const timer = window.setTimeout(() => setLeaving(l => l.filter(x => x.k !== k)), 900)
      void timer
    }
    const next = text ? { t: text, k: ++key.current } : null
    prev.current = next
    setCurrent(next)
  }, [text])

  return (
    <div className={`caption-layer caption-${size} ${className}`} aria-live="polite">
      {leaving.map(l => (
        <p key={`o${l.k}`} className="caption-line is-leaving" aria-hidden>
          {l.t}
        </p>
      ))}
      {current && (
        <SplitText key={`c${current.k}`} as="p" className="caption-line" text={current.t} step={step} focusPull />
      )}
    </div>
  )
}
