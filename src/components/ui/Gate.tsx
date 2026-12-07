import { useEffect, useState } from 'react'
import { siteConfig } from '../../data/siteConfig'
import { store, useStore } from '../../utils/store'
import { audio } from '../audio/AudioManager'
import { memories } from '../../data/memories'
import { SplitText } from '../typography/SplitText'

/** Preloads the hero photographs, fonts and the 3D chunk, reporting progress. */
function usePreload() {
  useEffect(() => {
    let done = 0
    const urls = memories.filter(m => m.image).slice(0, 4).map(m => m.image!)
    const total = urls.length + 2
    const bump = () => {
      done++
      store.set({ assetsProgress: done / total, assetsReady: done >= total })
    }
    urls.forEach(u => {
      const img = new Image()
      img.onload = img.onerror = bump
      img.src = u
    })
    document.fonts.ready.then(bump, bump)
    import('../../scenes/OpeningScene/IntroCanvas').then(bump, bump)
    const safety = window.setTimeout(() => store.set({ assetsReady: true, assetsProgress: 1 }), 6000)
    return () => window.clearTimeout(safety)
  }, [])
}

export function Gate() {
  usePreload()
  const phase = useStore(s => s.phase)
  const ready = useStore(s => s.assetsReady)
  const progress = useStore(s => s.assetsProgress)
  const [leaving, setLeaving] = useState(false)
  const [gone, setGone] = useState(false)

  useEffect(() => {
    if (phase !== 'gate') {
      setLeaving(true)
      const t = window.setTimeout(() => setGone(true), 1600)
      return () => window.clearTimeout(t)
    }
    setLeaving(false)
    setGone(false)
  }, [phase])

  if (gone) return null

  const enter = async (withSound: boolean) => {
    if (withSound) {
      await audio.unlock()
      void audio.setMusic('cinematic', { fade: 6 })
    }
    store.set({ phase: 'cake', runId: store.get().runId + 1 })
  }

  return (
    <div className="gate" data-leaving={leaving} role="dialog" aria-label="Welcome">
      <div className="gate-inner">
        {siteConfig.gate.kicker && <p className="gate-kicker">{siteConfig.gate.kicker}</p>}
        <h1 className="gate-title" aria-label={siteConfig.gate.titleLines.join(' ')}>
          {siteConfig.gate.titleLines.map((line, i) => (
            <span key={line} className="gate-line" aria-hidden>
              <SplitText text={line} step={55} duration={1600} delay={300 + i * 700} focusPull />
            </span>
          ))}
        </h1>
        <div className="gate-actions">
          <button className="btn btn-primary btn-lg" disabled={!ready} onClick={() => void enter(true)}>
            {ready ? siteConfig.gate.cta : 'Preparing'}
          </button>
          <div className="gate-progress" aria-hidden data-ready={ready}>
            <i style={{ transform: `scaleX(${progress})` }} />
          </div>
          <button className="link-quiet" disabled={!ready} onClick={() => void enter(false)}>
            Continue without sound
          </button>
        </div>
        <p className="gate-note">{siteConfig.gate.note}</p>
      </div>
    </div>
  )
}
