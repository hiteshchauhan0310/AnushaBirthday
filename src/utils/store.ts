import { useSyncExternalStore } from 'react'

export type Phase = 'gate' | 'cake' | 'darkness' | 'theatre' | 'scroll'
export type MicState = 'idle' | 'asking' | 'listening' | 'denied' | 'unavailable'

export interface AppState {
  phase: Phase
  /** Increments on replay so scenes remount cleanly. */
  runId: number
  candlesOut: boolean
  caption: string | null
  captionKey: number
  countdown: number | null
  promptVisible: boolean
  mic: MicState
  micLevel: number
  theatreStage: 0 | 1 | 2 | 3
  audioEnabled: boolean
  muted: boolean
  /** tune = Happy Birthday music box, voice = the recording itself */
  voicePhase: 'idle' | 'tune' | 'voice'
  nowPlaying: { id: string; title: string; kind: 'voice' | 'video' } | null
  voiceLevelAvailable: boolean
  assetsProgress: number
  assetsReady: boolean
  viewerOpen: string | null
  activeChapter: string
  /** which group of photographs the backdrop is showing */
  bgSet: string
  /** true once the lazy scenes are mounted and ScrollTrigger has measured them */
  storyReady: boolean
}

const initial: AppState = {
  phase: 'gate',
  runId: 0,
  candlesOut: false,
  caption: null,
  captionKey: 0,
  countdown: null,
  promptVisible: false,
  mic: 'idle',
  micLevel: 0,
  theatreStage: 0,
  audioEnabled: false,
  muted: false,
  voicePhase: 'idle',
  nowPlaying: null,
  voiceLevelAvailable: false,
  assetsProgress: 0,
  assetsReady: false,
  viewerOpen: null,
  activeChapter: 'opening',
  bgSet: 'Golden Memories',
  storyReady: false,
}

let state: AppState = initial
const listeners = new Set<() => void>()

export const store = {
  get: () => state,
  set(partial: Partial<AppState>) {
    state = { ...state, ...partial }
    listeners.forEach(l => l())
  },
  subscribe(l: () => void) {
    listeners.add(l)
    return () => listeners.delete(l)
  },
}

export function useStore<T>(selector: (s: AppState) => T): T {
  return useSyncExternalStore(store.subscribe, () => selector(state), () => selector(initial))
}
