import { Microphone, Stop } from '@phosphor-icons/react'
import { audio } from '../audio/AudioManager'
import { useStore } from '../../utils/store'
import type { Memory } from '../../types'
import { VoiceVisualizer } from '../audio/VoiceVisualizer'

/** Appears only when a memory has a voice note. Starts it, ducks the music, shows a living waveform. */
export function VoiceNoteButton({ memory }: { memory: Memory }) {
  const playing = useStore(s => s.nowPlaying)
  if (!memory.voiceNote) return null
  const active = playing?.kind === 'voice' && playing.id === memory.id
  return (
    <button
      className="voice-pill"
      data-active={active}
      onClick={e => {
        e.stopPropagation()
        if (active) void audio.stopVoice()
        else void audio.playVoice(memory.id, memory.voiceNote!, memory.title)
      }}
      aria-pressed={active}
      aria-label={active ? `Stop voice note for ${memory.title}` : `Play voice note for ${memory.title}`}
    >
      {active ? <Stop size={14} weight="fill" /> : <Microphone size={14} weight="light" />}
      <span>{active ? 'Playing' : 'Hear this one'}</span>
      <VoiceVisualizer active={active} bars={5} />
    </button>
  )
}
