import { audioConfig } from '../../data/audioConfig'
import { store } from '../../utils/store'

export interface BlowSession {
  stop: () => void
}

/**
 * Listens for a genuine breath: loud, broadband and weighted to low frequencies,
 * sustained for a short moment, and well above the room's own noise floor.
 * Must be started from a user gesture. Resolves to null if the mic is unavailable.
 */
export async function startBlowDetection(onBlow: () => void): Promise<BlowSession | null> {
  if (!navigator.mediaDevices?.getUserMedia) {
    store.set({ mic: 'unavailable' })
    return null
  }
  store.set({ mic: 'asking' })
  let stream: MediaStream
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
    })
  } catch {
    store.set({ mic: 'denied' })
    return null
  }

  const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
  const ctx = new Ctor()
  const src = ctx.createMediaStreamSource(stream)
  const analyser = ctx.createAnalyser()
  analyser.fftSize = 1024
  analyser.smoothingTimeConstant = 0.3
  src.connect(analyser) // deliberately NOT connected to destination: no feedback
  const time = new Float32Array(analyser.fftSize)
  const freq = new Uint8Array(analyser.frequencyBinCount)
  const binHz = ctx.sampleRate / analyser.fftSize
  const lowBins = Math.max(2, Math.floor(1600 / binHz))

  const cfg = audioConfig.blow
  let floor = 0.01
  let sustained = 0
  let last = performance.now()
  let raf = 0
  let done = false
  let lastLevelPush = 0

  store.set({ mic: 'listening' })

  const tick = () => {
    if (done) return
    const now = performance.now()
    const dt = now - last
    last = now
    analyser.getFloatTimeDomainData(time)
    let sum = 0
    for (let i = 0; i < time.length; i++) sum += time[i] * time[i]
    const rms = Math.sqrt(sum / time.length)

    analyser.getByteFrequencyData(freq)
    let low = 0
    let all = 0
    for (let i = 1; i < freq.length; i++) {
      all += freq[i]
      if (i <= lowBins) low += freq[i]
    }
    const lowRatio = all > 0 ? low / all : 0

    const breathy = rms > Math.max(cfg.threshold, floor * 2.6) && lowRatio > cfg.lowBandRatio * 0.7
    if (breathy) sustained += dt
    else {
      sustained = Math.max(0, sustained - dt * 1.5)
      floor = floor * 0.98 + rms * 0.02 // learn the room
    }
    if (now - lastLevelPush > 60) {
      lastLevelPush = now
      store.set({ micLevel: Math.min(1, rms / (cfg.threshold * 2.2)) })
    }
    if (sustained >= cfg.sustainMs) {
      done = true
      stop()
      onBlow()
      return
    }
    raf = requestAnimationFrame(tick)
  }

  const stop = () => {
    done = true
    cancelAnimationFrame(raf)
    stream.getTracks().forEach(t => t.stop())
    src.disconnect()
    void ctx.close().catch(() => {})
    store.set({ micLevel: 0 })
  }
  raf = requestAnimationFrame(tick)
  return { stop }
}
