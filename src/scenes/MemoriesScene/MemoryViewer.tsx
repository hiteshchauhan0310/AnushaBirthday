import { useCallback, useEffect, useRef } from 'react'
import { CaretLeft, CaretRight, X } from '@phosphor-icons/react'
import { memories } from '../../data/memories'
import { store, useStore } from '../../utils/store'
import { MediaImage } from '../../components/ui/MediaImage'
import { CinemaVideo } from '../../components/ui/CinemaVideo'
import { VoiceNoteButton } from '../../components/ui/VoiceNoteButton'
import { getLenis } from '../../utils/scroll'

const sorted = [...memories].sort((a, b) => a.order - b.order)

/** Full-screen viewer with keyboard, button and swipe navigation between all memories. */
export function MemoryViewer() {
  const id = useStore(s => s.viewerOpen)
  const closeRef = useRef<HTMLButtonElement>(null)
  const opener = useRef<Element | null>(null)
  const touch = useRef<{ x: number; y: number } | null>(null)
  const index = sorted.findIndex(m => m.id === id)
  const memory = sorted[index]

  const go = useCallback((dir: 1 | -1) => {
    const i = sorted.findIndex(m => m.id === store.get().viewerOpen)
    if (i < 0) return
    const n = (i + dir + sorted.length) % sorted.length
    store.set({ viewerOpen: sorted[n].id })
  }, [])
  const close = useCallback(() => store.set({ viewerOpen: null }), [])

  useEffect(() => {
    if (!id) return
    opener.current = document.activeElement
    getLenis()?.stop()
    closeRef.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close()
      else if (e.key === 'ArrowRight') go(1)
      else if (e.key === 'ArrowLeft') go(-1)
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      if (store.get().phase === 'scroll') getLenis()?.start()
      ;(opener.current as HTMLElement | null)?.focus?.()
    }
  }, [id === null, close, go])

  if (!memory) return null
  const isVideo = !!memory.video && !memory.image
  return (
    <div
      className="viewer"
      role="dialog"
      aria-modal="true"
      aria-label={memory.title || 'Photo viewer'}
      onPointerDown={e => { touch.current = { x: e.clientX, y: e.clientY } }}
      onPointerUp={e => {
        const t = touch.current
        touch.current = null
        if (!t) return
        const dx = e.clientX - t.x
        const dy = e.clientY - t.y
        if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.4) go(dx < 0 ? 1 : -1)
      }}
    >
      <button className="viewer-backdrop" aria-label="Close" onClick={close} tabIndex={-1} />
      <div className="viewer-stage" key={memory.id}>
        <div className="viewer-media">
          {isVideo ? (
            <CinemaVideo id={`${memory.id}-viewer`} src={memory.video!} title={memory.title} eager className="cinema-viewer" />
          ) : (
            <MediaImage src={memory.image} alt={memory.description ?? 'A photo of Anusha'} label={memory.title} eager />
          )}
        </div>
        <div className="viewer-caption">
          {memory.title && <h3 className="cap-title">{memory.title}</h3>}
          {memory.description && <p className="cap-desc">{memory.description}</p>}
          {memory.message && <p className="cap-msg">{memory.message}</p>}
          <VoiceNoteButton memory={memory} />
        </div>
      </div>
      <button ref={closeRef} className="viewer-close" onClick={close} aria-label="Close viewer">
        <X size={20} weight="light" />
      </button>
      <button className="viewer-nav prev" onClick={() => go(-1)} aria-label="Previous memory">
        <CaretLeft size={22} weight="light" />
      </button>
      <button className="viewer-nav next" onClick={() => go(1)} aria-label="Next memory">
        <CaretRight size={22} weight="light" />
      </button>
    </div>
  )
}
