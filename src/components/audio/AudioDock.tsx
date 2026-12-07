import { useState } from 'react'
import { SpeakerHigh, SpeakerSlash, Pause, Play, Sliders, X } from '@phosphor-icons/react'
import { audio } from './AudioManager'
import { audioConfig } from '../../data/audioConfig'
import { useStore } from '../../utils/store'
import { VoiceVisualizer } from './VoiceVisualizer'

/** Quiet corner control: mute, pause, levels, and what is currently playing. */
export function AudioDock() {
  const enabled = useStore(s => s.audioEnabled)
  const muted = useStore(s => s.muted)
  const playing = useStore(s => s.nowPlaying)
  const [open, setOpen] = useState(false)
  const [paused, setPaused] = useState(false)
  const [vals, setVals] = useState({ master: audioConfig.masterVolume, music: audioConfig.musicVolume, voice: audioConfig.voiceVolume })
  if (!enabled) return null

  const slider = (key: 'master' | 'music' | 'voice', label: string, apply: (v: number) => void) => (
    <label className="dock-slider">
      <span>{label}</span>
      <input
        type="range"
        min={0}
        max={1}
        step={0.01}
        value={vals[key]}
        onChange={e => {
          const v = Number(e.target.value)
          setVals(s => ({ ...s, [key]: v }))
          apply(v)
        }}
        aria-label={`${label} volume`}
      />
    </label>
  )

  return (
    <div className="audio-dock" data-open={open}>
      {open && (
        <div className="dock-panel" role="group" aria-label="Audio levels">
          {slider('master', 'Master', v => audio.setMaster(v))}
          {slider('music', 'Music', v => audio.setMusicVolume(v))}
          {slider('voice', 'Voice notes', v => audio.setVoiceVolume(v))}
        </div>
      )}
      <div className="dock-bar">
        <button className="dock-btn" onClick={() => audio.toggleMute()} aria-pressed={muted} aria-label={muted ? 'Unmute' : 'Mute'}>
          {muted ? <SpeakerSlash size={18} weight="light" /> : <SpeakerHigh size={18} weight="light" />}
        </button>
        <button
          className="dock-btn"
          onClick={() => {
            if (paused) audio.resumeAll()
            else audio.pauseAll()
            setPaused(!paused)
          }}
          aria-label={paused ? 'Resume audio' : 'Pause audio'}
        >
          {paused ? <Play size={18} weight="light" /> : <Pause size={18} weight="light" />}
        </button>
        <button className="dock-btn" onClick={() => setOpen(!open)} aria-expanded={open} aria-label="Audio levels">
          {open ? <X size={18} weight="light" /> : <Sliders size={18} weight="light" />}
        </button>
        {playing && (
          <div className="dock-now" aria-live="polite">
            <VoiceVisualizer active />
            <span>{playing.title}</span>
            {playing.kind === 'voice' && (
              <button className="dock-stop" onClick={() => void audio.stopVoice()} aria-label="Stop voice note">
                <X size={12} weight="bold" />
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
