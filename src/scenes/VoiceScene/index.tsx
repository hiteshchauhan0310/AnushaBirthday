import { useEffect, useRef } from 'react'
import { Play, Stop } from '@phosphor-icons/react'
import { audioConfig } from '../../data/audioConfig'
import { siteConfig } from '../../data/siteConfig'
import { audio } from '../../components/audio/AudioManager'
import { useStore } from '../../utils/store'
import { useAssetExists } from '../../hooks/useAssetExists'
import { VoiceVisualizer } from '../../components/audio/VoiceVisualizer'
import { anchorOf } from '../../data/chapters'
import { useBackdropSet, useBackdropGroup } from '../../hooks/useBackdropSet'

/**
 * "Listen": the one personal recording. Appears only if the file exists.
 * Press play and a music-box Happy Birthday rings first, a slow soothing bed
 * fades in underneath, and then the voice note begins.
 */
export default function VoiceScene() {
  const src = audioConfig.voiceNote.src
  const root = useRef<HTMLElement>(null)
  useBackdropSet(root, 'voice')
  const exists = useAssetExists(src)
  const playing = useStore(s => s.nowPlaying)
  const phase = useStore(s => s.voicePhase)
  const ring = useRef<HTMLButtonElement>(null)
  const active = playing?.kind === 'voice' && playing.id === 'voice-note'

  useEffect(() => {
    if (!active) { ring.current?.style.setProperty('--p', '0'); return }
    let raf = 0
    const loop = () => {
      const p = audio.getVoiceProgress()
      if (p && ring.current) ring.current.style.setProperty('--p', String(p.t / p.d))
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [active])

  if (!exists) return null

  const toggle = () => {
    if (active) void audio.stopVoice()
    else void audio.playVoice('voice-note', src, audioConfig.voiceNote.title, { intro: audioConfig.voiceNote.birthdayTune })
  }

  return (
    <section ref={root} id={anchorOf('voice')} className="voice-scene" aria-label="Voice note">
      <div className="vs-inner">
        <h2 className="vs-heading">{siteConfig.voice.heading}</h2>
        <p className="vs-sub">{siteConfig.voice.sub}</p>
        <button ref={ring} className="vs-play" data-active={active} onClick={toggle} aria-pressed={active} aria-label={active ? 'Stop the voice note' : 'Play the voice note'}>
          <svg viewBox="0 0 120 120" aria-hidden>
            <circle cx="60" cy="60" r="56" className="vs-track" />
            <circle cx="60" cy="60" r="56" className="vs-prog" pathLength={1} />
          </svg>
          <span className="vs-icon">{active ? <Stop size={30} weight="fill" /> : <Play size={30} weight="fill" />}</span>
        </button>
        <div className="vs-status" aria-live="polite">
          {phase === 'tune' ? <span>{siteConfig.voice.tuneLine}</span> : phase === 'voice' ? <><VoiceVisualizer active bars={13} /><span>{siteConfig.voice.playingLine}</span></> : <span>{siteConfig.voice.idleLine}</span>}
        </div>
      </div>
    </section>
  )
}
