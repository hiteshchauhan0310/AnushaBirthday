import { audioConfig } from '../../data/audioConfig'
import { store } from '../../utils/store'

/**
 * AudioManager: one Web Audio graph for the whole experience.
 *
 *   music tracks -> musicTrack gains -> musicBus -> duck -> master
 *   voice notes  ->               voiceBus (analyser) ----> master
 *
 * Routing HTMLMediaElements through GainNodes (instead of element.volume)
 * also makes volume control work on iOS Safari, which ignores element.volume.
 */

interface Track {
  gain: GainNode
  stop: () => void
}

type MusicKey = keyof typeof audioConfig.music

const clamp01 = (v: number) => Math.min(1, Math.max(0, v))

class AudioManagerImpl {
  private ctx: AudioContext | null = null
  private master!: GainNode
  private musicBus!: GainNode
  private duckGain!: GainNode
  private voiceBus!: GainNode
  private analyser!: AnalyserNode
  private freq = new Uint8Array(32)
  private tracks = new Map<MusicKey, Track>()
  private currentMusic: MusicKey | null = null
  private voiceEl: HTMLAudioElement | null = null
  private voiceNode: MediaElementAudioSourceNode | null = null
  private voiceFade: GainNode | null = null
  private ducks = new Set<string>()
  private paused = false
  private queue: { id: string; src: string; title: string }[] = []
  private musicVol = audioConfig.musicVolume
  private voiceVol = audioConfig.voiceVolume
  private masterVol = audioConfig.masterVolume
  private muted = false

  get enabled() {
    return !!this.ctx
  }

  /** Must be called from a user gesture. Safe to call repeatedly. */
  async unlock() {
    if (!this.ctx) {
      const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      if (!Ctor) return
      this.ctx = new Ctor()
      const c = this.ctx
      this.master = c.createGain()
      this.master.gain.value = this.masterVol
      this.master.connect(c.destination)
      this.duckGain = c.createGain()
      this.duckGain.connect(this.master)
      this.musicBus = c.createGain()
      this.musicBus.gain.value = this.musicVol
      this.musicBus.connect(this.duckGain)
      this.voiceBus = c.createGain()
      this.voiceBus.gain.value = this.voiceVol
      this.analyser = c.createAnalyser()
      this.analyser.fftSize = 64
      this.analyser.smoothingTimeConstant = 0.78
      this.voiceBus.connect(this.analyser)
      this.voiceBus.connect(this.master)
    }
    if (this.ctx.state === 'suspended') await this.ctx.resume().catch(() => {})
    store.set({ audioEnabled: true })
  }

  // ---------- music ----------

  async setMusic(key: MusicKey, opts: { fade?: number } = {}) {
    if (!this.ctx) return
    // while a voice note is live, scroll-driven score changes wait their turn
    if (key !== 'voice' && store.get().voicePhase !== 'idle') { this.musicBeforeVoice = key; return }
    if (this.currentMusic === key) return
    const c = this.ctx
    const fade = opts.fade ?? audioConfig.crossfade
    const prev = this.currentMusic ? this.tracks.get(this.currentMusic) : null
    this.currentMusic = key
    const track = await this.buildTrack(key)
    // A newer setMusic may have superseded this one while loading.
    if (this.currentMusic !== key) {
      track.stop()
      return
    }
    this.tracks.set(key, track)
    const now = c.currentTime
    track.gain.gain.cancelScheduledValues(now)
    track.gain.gain.setValueAtTime(0, now)
    track.gain.gain.linearRampToValueAtTime(1, now + fade)
    if (prev) {
      prev.gain.gain.cancelScheduledValues(now)
      prev.gain.gain.setValueAtTime(prev.gain.gain.value, now)
      prev.gain.gain.linearRampToValueAtTime(0, now + fade)
      window.setTimeout(() => prev.stop(), fade * 1000 + 100)
      for (const [k, t] of this.tracks) if (t === prev) this.tracks.delete(k)
    }
  }

  private async buildTrack(key: MusicKey): Promise<Track> {
    const c = this.ctx!
    const src = audioConfig.music[key]
    if (await fileExists(src, 'audio')) {
      const el = new Audio(src)
      el.loop = true
      el.crossOrigin = 'anonymous'
      const node = c.createMediaElementSource(el)
      const gain = c.createGain()
      node.connect(gain).connect(this.musicBus)
      await el.play().catch(() => {})
      return { gain, stop: () => { el.pause(); node.disconnect(); gain.disconnect() } }
    }
    return this.generativePad(key === 'letter' ? 'letter' : key === 'voice' ? 'soothing' : 'main')
  }

  /**
   * Generative ambient piano: slow chord changes, a soft bass note per chord and
   * sparse arpeggio notes with random velocity, all through a generated hall reverb.
   * Used until real music files are supplied.
   */
  private generativePad(mode: 'main' | 'letter' | 'soothing'): Track {
    const c = this.ctx!
    const out = c.createGain()
    out.gain.value = 2.4
    // generated hall impulse response (stereo, 3.2s)
    const len = Math.floor(c.sampleRate * 3.2)
    const ir = c.createBuffer(2, len, c.sampleRate)
    for (let ch = 0; ch < 2; ch++) {
      const d = ir.getChannelData(ch)
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6)
    }
    const conv = c.createConvolver()
    conv.buffer = ir
    const wet = c.createGain()
    wet.gain.value = 0.7
    const dry = c.createGain()
    dry.gain.value = 0.55
    const tone = c.createBiquadFilter()
    tone.type = 'lowpass'
    tone.frequency.value = mode === 'main' ? 2600 : 1900
    out.connect(tone)
    tone.connect(dry).connect(this.musicBus)
    tone.connect(conv)
    conv.connect(wet).connect(this.musicBus)

    const hz = (m: number) => 440 * Math.pow(2, (m - 69) / 12)
    // chords as MIDI notes: [bass, ...tones]
    const sets = {
      main: [[48, 60, 64, 67, 71], [45, 57, 60, 64, 67], [41, 57, 60, 64, 65], [43, 59, 62, 64, 67]], // Cmaj7 Am7 Fmaj7 G6
      letter: [[45, 57, 60, 64], [41, 57, 60, 65], [48, 55, 60, 64], [43, 55, 59, 62]], // Am F C G
      soothing: [[48, 60, 64, 67], [41, 57, 60, 64], [45, 57, 60, 64], [43, 55, 59, 62]], // C F Am G, calm
    }[mode]
    const cfg = { main: { bpm: 58, p: 0.55, vel: 1 }, letter: { bpm: 50, p: 0.42, vel: 0.85 }, soothing: { bpm: 44, p: 0.34, vel: 0.7 } }[mode]
    const beat = 60 / cfg.bpm

    const note = (when: number, midi: number, vel: number, long: boolean) => {
      const f0 = hz(midi)
      const dur = long ? 5 : 3.2
      for (const [mult, amp] of [[1, 1], [2, 0.32], [3, 0.1], [4, 0.04]] as const) {
        const o = c.createOscillator()
        o.type = 'sine'
        o.frequency.value = f0 * mult
        o.detune.value = (Math.random() - 0.5) * 6
        const g = c.createGain()
        const peak = 0.16 * vel * amp
        g.gain.setValueAtTime(0.0001, when)
        g.gain.exponentialRampToValueAtTime(peak, when + 0.012)
        g.gain.exponentialRampToValueAtTime(peak * 0.35, when + 0.35)
        g.gain.exponentialRampToValueAtTime(0.0001, when + dur / mult ** 0.3)
        o.connect(g).connect(out)
        o.start(when)
        o.stop(when + dur + 0.1)
      }
    }

    let nextBeat = c.currentTime + 0.3
    let beatIdx = 0
    let last = -1
    const tick = () => {
      if (!this.ctx) return
      while (nextBeat < c.currentTime + 0.9) {
        const chord = sets[Math.floor(beatIdx / 8) % sets.length]
        const pos = beatIdx % 8
        if (pos === 0) note(nextBeat, chord[0], 0.9 * cfg.vel, true)
        if (pos === 0 || pos === 4) note(nextBeat + 0.02, chord[1] + (pos === 4 ? 12 : 0), 0.55 * cfg.vel, true)
        // sparse melody on half-beats
        for (const off of [0, 0.5]) {
          if (Math.random() < cfg.p) {
            let idx = 1 + Math.floor(Math.random() * (chord.length - 1))
            if (idx === last) idx = 1 + ((idx) % (chord.length - 1))
            last = idx
            const oct = Math.random() < 0.6 ? 12 : 24
            note(nextBeat + off * beat + (Math.random() * 0.03), chord[idx] + oct, (0.35 + Math.random() * 0.45) * cfg.vel, false)
          }
        }
        nextBeat += beat
        beatIdx++
      }
    }
    tick()
    const timer = window.setInterval(tick, 250)
    return {
      gain: out,
      stop: () => {
        window.clearInterval(timer)
        out.disconnect()
        tone.disconnect()
        conv.disconnect()
      },
    }
  }

  // ---------- ducking ----------

  /** Lowers music while something louder (voice note, video with sound) is playing. */
  duck(token: string) {
    this.ducks.add(token)
    this.applyDuck()
  }
  release(token: string) {
    this.ducks.delete(token)
    this.applyDuck()
  }
  private applyDuck() {
    if (!this.ctx) return
    const now = this.ctx.currentTime
    const ducked = this.ducks.size > 0
    const target = ducked ? audioConfig.duckedMusicVolume / Math.max(this.musicVol, 0.0001) : 1
    const tc = (ducked ? audioConfig.duckAttack : audioConfig.duckRelease) / 3
    this.duckGain.gain.cancelScheduledValues(now)
    this.duckGain.gain.setValueAtTime(this.duckGain.gain.value, now)
    this.duckGain.gain.setTargetAtTime(clamp01(target), now, tc)
  }

  // ---------- voice notes ----------

  private introCancelled = false
  private musicBeforeVoice: MusicKey | null = null

  /** Soft music-box "Happy Birthday". Resolves when the last note has rung out. */
  async playBirthdayTune(): Promise<void> {
    if (!this.ctx) return
    const c = this.ctx
    const { volume, bpm } = audioConfig.birthdayTune
    const beat = 60 / bpm
    const D = 293.66, E = 329.63, Fs = 369.99, G = 392, A = 440, B = 493.88, C5 = 523.25, D5 = 587.33
    const song: [number, number][] = [
      [D, 0.75], [D, 0.25], [E, 1], [D, 1], [G, 1], [Fs, 2],
      [D, 0.75], [D, 0.25], [E, 1], [D, 1], [A, 1], [G, 2],
      [D, 0.75], [D, 0.25], [D5, 1], [B, 1], [G, 0.75], [Fs, 0.5], [E, 1.75],
      [C5, 0.75], [C5, 0.25], [B, 1], [G, 1], [A, 1], [G, 2.5],
    ]
    const out = c.createGain()
    out.gain.value = volume
    const echo = c.createDelay(1)
    echo.delayTime.value = beat * 0.75
    const fb = c.createGain()
    fb.gain.value = 0.32
    const lp = c.createBiquadFilter()
    lp.type = 'lowpass'
    lp.frequency.value = 2600
    echo.connect(lp).connect(fb).connect(echo)
    out.connect(this.master)
    out.connect(echo)
    echo.connect(this.master)
    let t = c.currentTime + 0.15
    for (const [f, len] of song) {
      for (const [mult, amp] of [[1, 0.5], [2, 0.16], [3, 0.06], [4.2, 0.05]] as const) {
        const o = c.createOscillator()
        o.type = 'sine'
        o.frequency.value = f * mult
        const g = c.createGain()
        g.gain.setValueAtTime(0.0001, t)
        g.gain.exponentialRampToValueAtTime(amp, t + 0.012)
        g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(0.9, len * beat * 1.5))
        o.connect(g).connect(out)
        o.start(t)
        o.stop(t + Math.max(0.9, len * beat * 1.5) + 0.05)
      }
      t += len * beat
    }
    const total = (t - c.currentTime + 1.2) * 1000
    await new Promise<void>(res => {
      const id = window.setInterval(() => { if (this.introCancelled) { window.clearInterval(id); res() } }, 80)
      window.setTimeout(() => { window.clearInterval(id); res() }, total)
    })
    out.gain.setTargetAtTime(0, c.currentTime, 0.2)
    window.setTimeout(() => { try { out.disconnect(); echo.disconnect() } catch { /* noop */ } }, 1500)
  }

  async playVoice(id: string, src: string, title: string, opts: { overlap?: boolean; intro?: boolean } = {}) {
    if (!this.ctx) await this.unlock()
    if (!this.ctx) return false
    if (opts.intro) {
      this.introCancelled = false
      const tok = `voice:${id}`
      this.duck(tok)
      store.set({ nowPlaying: { id, title, kind: 'voice' }, voicePhase: 'tune' })
      this.musicBeforeVoice = this.currentMusic
      void this.setMusic('voice', { fade: 2.4 })
      await this.playBirthdayTune()
      if (this.introCancelled) { this.release(tok); store.set({ nowPlaying: null, voicePhase: 'idle' }); void this.restoreMusic(); return false }
      await new Promise(r => setTimeout(r, audioConfig.birthdayTune.pauseAfterMs))
      this.release(tok)
    } else {
      this.musicBeforeVoice = this.currentMusic
    }
    if (!(opts.overlap ?? audioConfig.allowVoiceOverlap)) await this.stopVoice(0.25)
    const c = this.ctx
    const el = new Audio(src)
    el.crossOrigin = 'anonymous'
    const node = c.createMediaElementSource(el)
    const fade = c.createGain()
    fade.gain.value = 0
    node.connect(fade).connect(this.voiceBus)
    this.voiceEl = el
    this.voiceNode = node
    this.voiceFade = fade
    const token = `voice:${id}`
    el.onended = () => {
      this.release(token)
      this.cleanupVoice()
      store.set({ nowPlaying: null, voiceLevelAvailable: false, voicePhase: 'idle' })
      void this.restoreMusic()
      this.playNextInQueue()
    }
    el.onerror = () => {
      this.release(token)
      this.cleanupVoice()
      store.set({ nowPlaying: null })
    }
    try {
      await el.play()
    } catch {
      this.release(token)
      return false
    }
    this.duck(token)
    fade.gain.setTargetAtTime(1, c.currentTime, 0.06)
    store.set({ nowPlaying: { id, title, kind: 'voice' }, voiceLevelAvailable: true, voicePhase: 'voice' })
    return true
  }

  /** Bring the main score back after a voice note. */
  private async restoreMusic() {
    if (this.currentMusic === 'voice') await this.setMusic(this.musicBeforeVoice && this.musicBeforeVoice !== 'voice' ? this.musicBeforeVoice : 'cinematic', { fade: 3 })
  }

  async stopVoice(fade = 0.4) {
    this.introCancelled = true
    const el = this.voiceEl
    if (!el || !this.ctx) { store.set({ nowPlaying: null }); return }
    const g = this.voiceFade
    g?.gain.setTargetAtTime(0, this.ctx.currentTime, fade / 4)
    const id = store.get().nowPlaying?.id
    el.onended = null
    await new Promise(r => setTimeout(r, fade * 1000))
    el.pause()
    this.cleanupVoice()
    if (id) this.release(`voice:${id}`)
    store.set({ nowPlaying: null, voiceLevelAvailable: false, voicePhase: 'idle' })
    void this.restoreMusic()
  }

  private cleanupVoice() {
    try { this.voiceNode?.disconnect(); this.voiceFade?.disconnect() } catch { /* noop */ }
    this.voiceEl = null
    this.voiceNode = null
    this.voiceFade = null
  }

  setVoiceQueue(items: { id: string; src: string; title: string }[]) {
    this.queue = items
  }
  private queueIndex = -1
  async playQueue() {
    this.queueIndex = 0
    const first = this.queue[0]
    if (first) await this.playVoice(first.id, first.src, first.title)
  }
  private playNextInQueue() {
    if (this.queueIndex < 0) return
    this.queueIndex++
    const next = this.queue[this.queueIndex]
    if (next) void this.playVoice(next.id, next.src, next.title)
    else this.queueIndex = -1
  }

  /** Current position of the voice note, for progress rings. */
  getVoiceProgress(): { t: number; d: number } | null {
    const el = this.voiceEl
    if (!el || !isFinite(el.duration)) return null
    return { t: el.currentTime, d: el.duration }
  }

  isVoicePlaying(id?: string) {
    const np = store.get().nowPlaying
    return !!np && np.kind === 'voice' && (!id || np.id === id)
  }

  /** 0..1 energy and a short spectrum for the visualiser. */
  getLevels(): Uint8Array | null {
    if (!this.ctx || !this.voiceEl) return null
    this.analyser.getByteFrequencyData(this.freq)
    return this.freq
  }

  // ---------- global controls ----------

  setMaster(v: number) {
    this.masterVol = clamp01(v)
    if (this.ctx && !this.muted) this.master.gain.setTargetAtTime(this.masterVol, this.ctx.currentTime, 0.05)
  }
  setMusicVolume(v: number) {
    this.musicVol = clamp01(v)
    if (this.ctx) this.musicBus.gain.setTargetAtTime(this.musicVol, this.ctx.currentTime, 0.1)
  }
  setVoiceVolume(v: number) {
    this.voiceVol = clamp01(v)
    if (this.ctx) this.voiceBus.gain.setTargetAtTime(this.voiceVol, this.ctx.currentTime, 0.1)
  }
  setMuted(m: boolean) {
    this.muted = m
    store.set({ muted: m })
    if (this.ctx) this.master.gain.setTargetAtTime(m ? 0 : this.masterVol, this.ctx.currentTime, 0.12)
  }
  toggleMute() {
    this.setMuted(!this.muted)
  }
  pauseAll() {
    this.paused = true
    void this.ctx?.suspend()
    this.voiceEl?.pause()
  }
  resumeAll() {
    this.paused = false
    void this.ctx?.resume()
    void this.voiceEl?.play().catch(() => {})
  }
  get isPaused() {
    return this.paused
  }

  /** Short synthesised effect, used for blow-out and card flips. */
  sfx(kind: 'whoosh' | 'flip' | 'chime') {
    if (!this.ctx || this.muted) return
    const c = this.ctx
    const now = c.currentTime
    const g = c.createGain()
    g.connect(this.master)
    if (kind === 'whoosh') {
      const buf = c.createBuffer(1, c.sampleRate * 1.4, c.sampleRate)
      const d = buf.getChannelData(0)
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length)
      const src = c.createBufferSource()
      src.buffer = buf
      const bp = c.createBiquadFilter()
      bp.type = 'bandpass'
      bp.frequency.setValueAtTime(500, now)
      bp.frequency.exponentialRampToValueAtTime(180, now + 1.2)
      g.gain.setValueAtTime(0.0001, now)
      g.gain.exponentialRampToValueAtTime(0.22, now + 0.12)
      g.gain.exponentialRampToValueAtTime(0.0001, now + 1.3)
      src.connect(bp).connect(g)
      src.start(now)
    } else if (kind === 'flip') {
      const o = c.createOscillator()
      o.type = 'triangle'
      o.frequency.setValueAtTime(900, now)
      o.frequency.exponentialRampToValueAtTime(260, now + 0.12)
      g.gain.setValueAtTime(0.0001, now)
      g.gain.exponentialRampToValueAtTime(0.06, now + 0.02)
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.16)
      o.connect(g)
      o.start(now)
      o.stop(now + 0.2)
    } else {
      for (const [i, f] of [783.99, 1174.66, 1567.98].entries()) {
        const o = c.createOscillator()
        o.type = 'sine'
        o.frequency.value = f
        const gg = c.createGain()
        gg.gain.setValueAtTime(0.0001, now + i * 0.09)
        gg.gain.exponentialRampToValueAtTime(0.05, now + i * 0.09 + 0.02)
        gg.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.09 + 1.6)
        o.connect(gg).connect(this.master)
        o.start(now + i * 0.09)
        o.stop(now + i * 0.09 + 1.7)
      }
    }
  }

  /** Dev/testing aid: current gain values. */
  debug() {
    return {
      enabled: this.enabled,
      musicBus: this.musicBus?.gain.value ?? null,
      duck: this.duckGain?.gain.value ?? null,
      voiceBus: this.voiceBus?.gain.value ?? null,
      master: this.master?.gain.value ?? null,
      ducks: [...this.ducks],
      music: this.currentMusic,
      ctx: this.ctx?.state ?? null,
    }
  }
}

async function fileExists(url: string, kind: 'audio'): Promise<boolean> {
  try {
    const res = await fetch(url, { method: 'HEAD' })
    if (!res.ok) return false
    const type = res.headers.get('content-type') ?? ''
    return kind === 'audio' && !type.includes('html')
  } catch {
    return false
  }
}

export const audio = new AudioManagerImpl()
if (import.meta.env.DEV) (window as unknown as { __audio: AudioManagerImpl }).__audio = audio
