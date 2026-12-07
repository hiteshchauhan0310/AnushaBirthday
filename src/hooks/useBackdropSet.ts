import { useEffect, type RefObject } from 'react'
import { store } from '../utils/store'

/** While `ref` is mostly on screen, the backdrop shows the named photo set. */
export function useBackdropSet(ref: RefObject<HTMLElement | null>, name: string) {
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) store.set({ bgSet: name }) }, { rootMargin: '-35% 0px -35% 0px' })
    io.observe(el)
    return () => io.disconnect()
  }, [ref, name])
}

/** Same, for a group of elements that each carry data-bgset. */
export function useBackdropGroup(root: RefObject<HTMLElement | null>, selector: string) {
  useEffect(() => {
    const el = root.current
    if (!el) return
    const io = new IntersectionObserver(entries => {
      for (const e of entries) if (e.isIntersecting) store.set({ bgSet: (e.target as HTMLElement).dataset.bgset ?? 'Golden Memories' })
    }, { rootMargin: '-40% 0px -40% 0px' })
    el.querySelectorAll(selector).forEach(n => io.observe(n))
    return () => io.disconnect()
  }, [root, selector])
}
