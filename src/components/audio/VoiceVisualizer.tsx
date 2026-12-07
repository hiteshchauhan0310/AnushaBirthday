import { useEffect, useRef } from 'react'
import { audio } from './AudioManager'
import { prefersReducedMotion } from '../../utils/env'

/** Seven slender bars that breathe with the voice. Writes styles directly, no React state per frame. */
export function VoiceVisualizer({ active, bars = 7 }: { active: boolean; bars?: number }) {
  const root = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    if (!active || !root.current) return
    const els = Array.from(root.current.children) as HTMLElement[]
    if (prefersReducedMotion()) {
      els.forEach(e => (e.style.transform = 'scaleY(0.55)'))
      return
    }
    let raf = 0
    const loop = (t: number) => {
      const lv = audio.getLevels()
      els.forEach((e, i) => {
        let v = 0.18 + 0.2 * Math.abs(Math.sin(t / 380 + i * 0.9))
        if (lv) {
          const bin = lv[Math.min(lv.length - 1, 1 + i * 2)] / 255
          v = Math.max(v * 0.6, 0.12 + bin * 0.95)
        }
        e.style.transform = `scaleY(${Math.min(1, v).toFixed(3)})`
      })
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [active])
  return (
    <span ref={root} className="viz" aria-hidden data-active={active}>
      {Array.from({ length: bars }, (_, i) => (
        <i key={i} />
      ))}
    </span>
  )
}
