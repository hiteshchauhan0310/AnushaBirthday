import { useEffect, useMemo, useRef, useState } from 'react'
import { memories, cards, memoryById } from '../../data/memories'
import { store, useStore } from '../../utils/store'
import { prefersReducedMotion } from '../../utils/env'

const thumb = (src: string) => src.replace(/\.webp$/, '-thumb.webp')

/** Photographs per backdrop set. Chapters use their own pictures; the others use a calm selection. */
function buildSets(): Record<string, string[]> {
  const sets: Record<string, string[]> = {}
  for (const m of memories) if (m.image) (sets[m.chapter] ??= []).push(m.image)
  const fav = cards.map(c => memoryById(c.memoryId)?.image).filter(Boolean) as string[]
  sets.cards = fav
  // the quiet scenes use solo portraits only
  const solo = ['photo-11', 'photo-02', 'photo-04', 'photo-01'].map(id => memoryById(id)?.image).filter(Boolean) as string[]
  sets.voice = solo
  sets.letter = solo.slice().reverse()
  return sets
}

/**
 * Her pictures as a living background: low opacity, crossfading by chapter,
 * plus a soft "lens" that follows the cursor and reveals the photograph more
 * clearly. The lens is one element moved with transforms only (compositor).
 */
export function StoryBackdrop() {
  const phase = useStore(s => s.phase)
  const set = useStore(s => s.bgSet)
  const sets = useMemo(buildSets, [])
  const [layers, setLayers] = useState<{ a: string; b: string; front: 'a' | 'b' }>({ a: '', b: '', front: 'a' })
  const idx = useRef(0)
  const lens = useRef<HTMLDivElement>(null)
  const lensImg = useRef<HTMLImageElement>(null)
  const [lensSrc, setLensSrc] = useState('')
  const hidden = set === 'none' || phase !== 'scroll'

  // choose pictures: change set on chapter change, rotate slowly otherwise
  useEffect(() => {
    if (hidden) return
    const list = sets[set] ?? sets['Golden Memories']
    if (!list?.length) return
    const show = (i: number) => {
      const src = list[i % list.length]
      // the lens follows the crossfade so both always show the same picture
      window.setTimeout(() => setLensSrc(src), 1100)
      setLayers(l => (l.front === 'a' ? { ...l, b: thumb(src), front: 'b' } : { ...l, a: thumb(src), front: 'a' }))
    }
    idx.current = Math.floor(Math.random() * list.length)
    show(idx.current)
    if (prefersReducedMotion()) return
    const t = window.setInterval(() => {
      if (document.hidden) return
      show(++idx.current)
    }, 7500)
    return () => window.clearInterval(t)
  }, [set, hidden, sets])

  // cursor lens (fine pointers only)
  useEffect(() => {
    if (hidden || !window.matchMedia('(hover: hover) and (pointer: fine)').matches || prefersReducedMotion()) return
    const el = lens.current
    const img = lensImg.current
    if (!el || !img) return
    const R = 240
    let tx = innerWidth / 2, ty = innerHeight / 2, x = tx, y = ty, raf = 0, on = false
    const loop = () => {
      x += (tx - x) * 0.12
      y += (ty - y) * 0.12
      el.style.transform = `translate3d(${x - R}px, ${y - R}px, 0)`
      img.style.transform = `translate3d(${R - x}px, ${R - y}px, 0)`
      raf = requestAnimationFrame(loop)
    }
    const move = (e: PointerEvent) => {
      tx = e.clientX
      ty = e.clientY
      if (!on) { on = true; x = tx; y = ty; el.dataset.on = 'true' }
    }
    const leave = () => { on = false; el.dataset.on = 'false' }
    raf = requestAnimationFrame(loop)
    window.addEventListener('pointermove', move, { passive: true })
    document.documentElement.addEventListener('pointerleave', leave)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('pointermove', move)
      document.documentElement.removeEventListener('pointerleave', leave)
    }
  }, [hidden])

  return (
    <div className="backdrop" data-hidden={hidden} aria-hidden>
      <img className="bd-layer" data-on={layers.front === 'a'} src={layers.a || undefined} alt="" decoding="async" />
      <img className="bd-layer" data-on={layers.front === 'b'} src={layers.b || undefined} alt="" decoding="async" />
      <div className="bd-shade" />
      <div ref={lens} className="bd-lens" data-on="false">
        <img ref={lensImg} src={lensSrc || undefined} alt="" decoding="async" />
      </div>
    </div>
  )
}
export const setBackdrop = (name: string) => store.set({ bgSet: name })
