import { useEffect, useState } from 'react'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { chapters } from '../../data/chapters'
import { store, useStore } from '../../utils/store'
import { scrollToEl } from '../../utils/scroll'

/** Section-based progress: a quiet vertical rail with the current chapter named. */
export function ProgressIndicator() {
  const phase = useStore(s => s.phase)
  const active = useStore(s => s.activeChapter)
  const ready = useStore(s => s.storyReady)
  const [present, setPresent] = useState(() => chapters.filter(c => !c.optional))

  useEffect(() => {
    if (phase !== 'scroll' || !ready) return
    let triggers: (ScrollTrigger | null)[] = []
    let tries = 0
    // scenes are lazy-loaded, so wait until every anchor exists before wiring triggers
    const wire = () => {
      if (chapters.filter(c => !c.optional).every(c => document.getElementById(c.anchor))) {
        const live = chapters.filter(c => document.getElementById(c.anchor))
        setPresent(live)
        triggers = live.map(c =>
          ScrollTrigger.create({
            trigger: document.getElementById(c.anchor)!,
            start: 'top 55%',
            end: 'bottom 55%',
            onToggle: self => self.isActive && store.set({ activeChapter: c.id }),
          }),
        )
        return
      }
      if (tries++ < 60) timer = window.setTimeout(wire, 250)
    }
    let timer = window.setTimeout(wire, 100)
    return () => {
      window.clearTimeout(timer)
      triggers.forEach(t => t?.kill())
    }
  }, [phase, ready])

  if (phase !== 'scroll') return null
  return (
    <nav className="progress" aria-label="Chapters">
      <ol>
        {present.map(c => (
          <li key={c.id}>
            <button onClick={() => scrollToEl(`#${c.anchor}`)} aria-current={active === c.id ? 'true' : undefined} aria-label={c.label}>
              <span className="p-label">{c.label}</span>
              <i />
            </button>
          </li>
        ))}
      </ol>
    </nav>
  )
}
