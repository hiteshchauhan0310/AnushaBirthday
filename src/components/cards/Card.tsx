import { memo, useCallback, useRef, useState } from 'react'
import { gsap } from 'gsap'
import { ArrowsOutSimple } from '@phosphor-icons/react'
import type { CardConfig, Memory } from '../../types'
import { MediaImage } from '../ui/MediaImage'
import { audio } from '../audio/AudioManager'
import { toRoman } from '../../data/memories'
import { prefersReducedMotion } from '../../utils/env'

interface Props {
  config: CardConfig
  memory: Memory
  index: number
  total: number
  size?: 'deck' | 'xl'
  onInspect?: () => void
}

const pad = (n: number) => String(n).padStart(2, '0')

/**
 * Original collectible card. Three independent layers so nothing fights:
 *  - .card-tilt  : GSAP quickTo on rotation only (pointer tilt, desktop)
 *  - .card-flip  : CSS transition (click / tap)
 *  - foil + glare: CSS custom properties written straight to the DOM
 */
export const Card = memo(function Card({ config, memory, index, total, size = 'deck', onInspect }: Props) {
  const tilt = useRef<HTMLDivElement>(null)
  const scene = useRef<HTMLDivElement>(null)
  const quick = useRef<{ rx: gsap.QuickToFunc; ry: gsap.QuickToFunc } | null>(null)
  const [flipped, setFlipped] = useState(false)

  const ensureQuick = () => {
    if (!quick.current && tilt.current) {
      quick.current = {
        rx: gsap.quickTo(tilt.current, 'rotationX', { duration: 0.5, ease: 'power3.out' }),
        ry: gsap.quickTo(tilt.current, 'rotationY', { duration: 0.5, ease: 'power3.out' }),
      }
      gsap.set(tilt.current, { transformPerspective: 1100 })
    }
    return quick.current!
  }

  const onMove = useCallback((e: React.PointerEvent) => {
    if (e.pointerType !== 'mouse' || prefersReducedMotion() || !scene.current) return
    const r = scene.current.getBoundingClientRect()
    const px = (e.clientX - r.left) / r.width
    const py = (e.clientY - r.top) / r.height
    const q = ensureQuick()
    q.rx((0.5 - py) * 20)
    q.ry((px - 0.5) * 26)
    const s = scene.current.style
    s.setProperty('--px', `${(px * 100).toFixed(1)}%`)
    s.setProperty('--py', `${(py * 100).toFixed(1)}%`)
    s.setProperty('--sx', `${((0.5 - px) * 30).toFixed(1)}px`)
    s.setProperty('--sy', `${((py - 0.5) * 24 + 26).toFixed(1)}px`)
    s.setProperty('--glare', '1')
  }, [])

  const onLeave = useCallback(() => {
    if (!scene.current) return
    const q = ensureQuick()
    q.rx(0)
    q.ry(0)
    const s = scene.current.style
    s.setProperty('--px', '50%')
    s.setProperty('--py', '50%')
    s.setProperty('--sx', '0px')
    s.setProperty('--sy', '26px')
    s.setProperty('--glare', '0')
  }, [])

  const flip = () => {
    setFlipped(f => !f)
    audio.sfx('flip')
  }

  return (
    <div
      ref={scene}
      className={`card-scene card-${size}`}
      data-style={config.style}
      data-flipped={flipped}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
    >
      <div className="card-shadow" aria-hidden />
      <div ref={tilt} className="card-tilt">
        <div className="card-flip">
          <button className="card-face card-front" onClick={flip} aria-label={`Card ${index + 1}, ${config.category}. Tap to turn the card over.`} aria-pressed={flipped}>
            <span className="cf-frame" aria-hidden />
            <span className="cf-photo">
              <MediaImage src={memory.image} alt="" focus={memory.focus} label={memory.title} />
              <span className="cf-vignette" aria-hidden />
            </span>
            <span className="cf-foil" aria-hidden />
            <span className="cf-glare" aria-hidden />
            <span className="cf-head">
              <span className="cf-cat">{config.category}</span>
              <span className="cf-no">No. {pad(index + 1)}</span>
            </span>
            <span className="cf-foot">
              {config.title && <span className="cf-title">{config.title}</span>}
              <span className="cf-rarity">{config.rarity}</span>
            </span>
            <span className="cf-reveal" aria-hidden>
              <span>Turn over to read</span>
            </span>
          </button>
          <button className="card-face card-back" onClick={flip} aria-label="Card message. Tap to turn back." tabIndex={flipped ? 0 : -1}>
            <span className="cf-frame" aria-hidden />
            <span className="cb-mark" aria-hidden>
              A
            </span>
            <span className="cb-cat">{config.category}</span>
            <span className="cb-msg">{config.message}</span>
            <span className="cb-foot">
              <span>No. {pad(index + 1)}</span>
              <span>{pad(total)} in the collection</span>
            </span>
            <span className="cf-glare" aria-hidden />
          </button>
        </div>
      </div>
      {onInspect && (
        <button className="card-inspect" onClick={onInspect} aria-label={`View card ${index + 1} larger`}>
          <ArrowsOutSimple size={16} weight="light" />
        </button>
      )}
    </div>
  )
})
