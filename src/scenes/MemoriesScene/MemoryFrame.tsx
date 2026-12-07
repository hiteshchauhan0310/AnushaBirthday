import { memo } from 'react'
import type { Memory } from '../../types'
import { MediaImage } from '../../components/ui/MediaImage'
import { CinemaVideo } from '../../components/ui/CinemaVideo'
import { VoiceNoteButton } from '../../components/ui/VoiceNoteButton'
import { store } from '../../utils/store'

export type Variant = 'left' | 'right' | 'center' | 'wide' | 'tri'

interface Props {
  memory: Memory
  variant: Variant
  /** position within a triptych, drives vertical offset and parallax speed */
  depth?: number
}

/** One memory in the film: a large frame, selective-focus caption, optional voice note. */
export const MemoryFrame = memo(function MemoryFrame({ memory, variant, depth }: Props) {
  const isVideo = !!memory.video && !memory.image
  // cursor-following light on the picture (fine pointers only; writes two custom properties on one element)
  const onMove = (e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType !== 'mouse') return
    const m = e.currentTarget.querySelector<HTMLElement>('.frame-media')
    if (!m) return
    const r = m.getBoundingClientRect()
    m.style.setProperty('--px', `${((e.clientX - r.left) / r.width) * 100}%`)
    m.style.setProperty('--py', `${((e.clientY - r.top) / r.height) * 100}%`)
  }
  return (
    <figure className={`frame frame-${variant}`} data-kind={isVideo ? 'video' : 'photo'} data-depth={depth} onPointerMove={onMove}>
      <div className="frame-media" style={{ aspectRatio: String(memory.aspect) }}>
        {isVideo ? (
          <CinemaVideo id={memory.id} src={memory.video!} title={memory.title} />
        ) : (
          <button className="frame-open" onClick={() => store.set({ viewerOpen: memory.id })} aria-label={`Open ${memory.title}`}>
            <span className="frame-parallax">
              <MediaImage src={memory.image} alt={memory.description ?? (memory.message ? `Anusha. ${memory.message}` : 'A photo of Anusha')} focus={memory.focus} label={memory.title} />
            </span>
          </button>
        )}
        <span className="frame-sheen" aria-hidden />
        <span className="frame-veil" aria-hidden />
      </div>
      <figcaption className="frame-caption" data-empty={!memory.message && !memory.description && !memory.voiceNote}>
        {memory.title && <h3 className="cap-title">{memory.title}</h3>}
        {memory.description && <p className="cap-desc">{memory.description}</p>}
        {memory.date && <time className="cap-date">{memory.date}</time>}
        {memory.message && <p className="cap-msg">{memory.message}</p>}
        <VoiceNoteButton memory={memory} />
      </figcaption>
    </figure>
  )
})
