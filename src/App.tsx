import { lazy, Suspense, useEffect } from 'react'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { ErrorBoundary } from './components/ui/ErrorBoundary'
import { Gate } from './components/ui/Gate'
import { ProgressIndicator } from './components/ui/ProgressIndicator'
import { AudioDock } from './components/audio/AudioDock'
import { StoryBackdrop } from './components/ui/StoryBackdrop'
import OpeningScene, { finishTheatreInstantly } from './scenes/OpeningScene'
import { initScroll, destroyScroll, lockScroll, scrollToEl } from './utils/scroll'
import { store, useStore } from './utils/store'
import { audio } from './components/audio/AudioManager'
import { validateMedia } from './utils/validateMedia'
import { memories } from './data/memories'
import { audioConfig } from './data/audioConfig'

const MemoriesScene = lazy(() => import('./scenes/MemoriesScene'))
const InterludeScene = lazy(() => import('./scenes/InterludeScene'))
const VoiceScene = lazy(() => import('./scenes/VoiceScene'))
const CollectibleScene = lazy(() => import('./scenes/CollectibleScene'))
const LetterScene = lazy(() => import('./scenes/LetterScene'))
const FinaleScene = lazy(() => import('./scenes/FinaleScene'))

export default function App() {
  const phase = useStore(s => s.phase)
  const unlocked = phase === 'scroll'

  useEffect(() => {
    initScroll()
    lockScroll()
    validateMedia()
    // voice-note queue from audioConfig / memories
    const queue = (audioConfig.voiceNoteOrder.length ? audioConfig.voiceNoteOrder.map(id => memories.find(m => m.id === id)) : memories.filter(m => m.voiceNote))
      .filter(m => m?.voiceNote)
      .map(m => ({ id: m!.id, src: m!.voiceNote!, title: m!.title }))
    audio.setVoiceQueue(queue)
    // dev/testing deep link: ?skip jumps straight past the intro
    const q = new URLSearchParams(location.search)
    if (q.has('skip')) {
      store.set({ assetsReady: true })
      finishTheatreInstantly()
      store.set({ phase: 'scroll' })
      const target = q.get('skip')
      if (target) window.setTimeout(() => scrollToEl(`#scene-${target}`, { immediate: true }), 400)
    }
    return () => destroyScroll()
  }, [])

  useEffect(() => {
    if (!unlocked) { store.set({ storyReady: false }); return }
    // wait for every lazy scene to exist, measure once, then announce readiness
    let tries = 0
    let t = 0
    const check = () => {
      const all = ['memories', 'cards', 'letter', 'finale'].every(k => document.getElementById(`scene-${k}`))
      if (all || tries++ > 80) {
        t = window.setTimeout(() => { ScrollTrigger.refresh(); store.set({ storyReady: true }) }, 500)
      } else t = window.setTimeout(check, 100)
    }
    check()
    return () => window.clearTimeout(t)
  }, [unlocked])

  return (
    <ErrorBoundary label="app">
      <Gate />
      <StoryBackdrop />
      <main>
        <ErrorBoundary label="opening">
          <OpeningScene />
        </ErrorBoundary>
        {unlocked && (
          <Suspense fallback={<div className="scene-loading" aria-busy />}>
            <ErrorBoundary label="memories"><MemoriesScene /></ErrorBoundary>
            <ErrorBoundary label="interlude"><InterludeScene /></ErrorBoundary>
            <ErrorBoundary label="cards"><CollectibleScene /></ErrorBoundary>
            <ErrorBoundary label="voice"><VoiceScene /></ErrorBoundary>
            <ErrorBoundary label="letter"><LetterScene /></ErrorBoundary>
            <ErrorBoundary label="finale"><FinaleScene /></ErrorBoundary>
          </Suspense>
        )}
      </main>
      <ProgressIndicator />
      <AudioDock />
    </ErrorBoundary>
  )
}
