import { useCallback, useEffect, useRef, useState } from 'react'
import { Play, Pause, ArrowCounterClockwise, SpeakerHigh, SpeakerSlash } from '@phosphor-icons/react'
import { audio } from '../audio/AudioManager'
import { store } from '../../utils/store'
import { MissingMedia } from './MediaImage'

let current: HTMLVideoElement | null = null

interface Props {
  id: string
  src: string
  title: string
  className?: string
  /** Load immediately instead of when near the viewport. */
  eager?: boolean
}

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`

/**
 * A video in a cinematic frame. Only one plays at a time, nothing autoplays,
 * and music ducks while a video with sound is playing.
 */
export function CinemaVideo({ id, src, title, className = '', eager }: Props) {
  const ref = useRef<HTMLVideoElement>(null)
  const wrap = useRef<HTMLDivElement>(null)
  const [url, setUrl] = useState<string | undefined>(eager ? src : undefined)
  const [state, setState] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle')
  const [playing, setPlaying] = useState(false)
  const [ended, setEnded] = useState(false)
  const [muted, setMuted] = useState(false)
  const [vol, setVol] = useState(1)
  const [time, setTime] = useState({ t: 0, d: 0 })
  const token = `video:${id}`

  useEffect(() => {
    if (url || !wrap.current) return
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setUrl(src)
          io.disconnect()
        }
      },
      { rootMargin: '400px' },
    )
    io.observe(wrap.current)
    return () => io.disconnect()
  }, [url, src])

  useEffect(
    () => () => {
      audio.release(token)
      if (current === ref.current) current = null
    },
    [token],
  )

  const play = useCallback(async () => {
    const v = ref.current
    if (!v) return
    if (current && current !== v) current.pause()
    current = v
    if (ended) v.currentTime = 0
    try {
      await v.play()
    } catch {
      /* blocked or interrupted: the user can tap again */
    }
  }, [ended])

  const toggle = () => {
    const v = ref.current
    if (!v) return
    if (v.paused) void play()
    else v.pause()
  }

  const onPlay = () => {
    setPlaying(true)
    setEnded(false)
    if (!ref.current?.muted) audio.duck(token)
    store.set({ nowPlaying: { id, title, kind: 'video' } })
  }
  const onPause = () => {
    setPlaying(false)
    audio.release(token)
    if (store.get().nowPlaying?.id === id) store.set({ nowPlaying: null })
  }

  return (
    <div ref={wrap} className={`cinema ${className}`} data-playing={playing} data-state={state}>
      {state === 'error' ? (
        <MissingMedia label={title} className="cinema-missing" />
      ) : (
        <video
          ref={ref}
          poster={src.replace(/.mp4$/, ".jpg")}
          src={url ? `${url}#t=0.1` : undefined}
          preload={url ? 'metadata' : 'none'}
          playsInline
          muted={muted}
          onLoadStart={() => url && setState('loading')}
          onLoadedMetadata={e => { const d = e.currentTarget.duration; setTime(t => ({ ...t, d })) }}
          onLoadedData={() => setState('ready')}
          onWaiting={() => setState('loading')}
          onCanPlay={() => setState('ready')}
          onError={() => setState('error')}
          onPlay={onPlay}
          onPause={onPause}
          onEnded={() => { setEnded(true); setPlaying(false); audio.release(token) }}
          onTimeUpdate={e => setTime({ t: e.currentTarget.currentTime, d: e.currentTarget.duration || 0 })}
          onClick={toggle}
          aria-label={title || 'Video'}
        />
      )}
      {state === 'loading' && url && <div className="cinema-loader" aria-label="Loading video"><i /></div>}
      {!playing && state !== 'error' && (
        <button className="cinema-big" onClick={toggle} aria-label={ended ? `Replay ${title}` : `Play ${title}`}>
          {ended ? <ArrowCounterClockwise size={26} weight="light" /> : <Play size={26} weight="fill" />}
        </button>
      )}
      {state !== 'error' && (
        <div className="cinema-bar" onClick={e => e.stopPropagation()}>
          <button onClick={toggle} aria-label={playing ? 'Pause' : 'Play'}>
            {playing ? <Pause size={16} weight="fill" /> : <Play size={16} weight="fill" />}
          </button>
          <button onClick={() => { const v = ref.current; if (v) { v.currentTime = 0; void play() } }} aria-label="Replay">
            <ArrowCounterClockwise size={16} />
          </button>
          <input
            className="cinema-seek"
            type="range"
            min={0}
            max={time.d || 1}
            step={0.05}
            value={time.t}
            onChange={e => { if (ref.current) ref.current.currentTime = Number(e.target.value) }}
            aria-label="Seek"
          />
          <span className="cinema-time">{fmt(time.t)}</span>
          <button onClick={() => setMuted(m => !m)} aria-label={muted ? 'Unmute video' : 'Mute video'}>
            {muted ? <SpeakerSlash size={16} /> : <SpeakerHigh size={16} />}
          </button>
          <input
            className="cinema-vol"
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={muted ? 0 : vol}
            onChange={e => {
              const n = Number(e.target.value)
              setVol(n)
              setMuted(n === 0)
              if (ref.current) ref.current.volume = n
            }}
            aria-label="Video volume"
          />
        </div>
      )}
    </div>
  )
}
