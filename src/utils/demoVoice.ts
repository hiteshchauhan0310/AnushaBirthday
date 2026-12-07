import { memories } from '../data/memories'

/** DEV ONLY (?demoVoice): attaches a synthesised tone as a voice note to the first two memories so ducking can be tested. */
export function installDemoVoice() {
  if (!new URLSearchParams(location.search).has('demoVoice')) return
  const sr = 22050
  const secs = 6
  const n = sr * secs
  const buf = new ArrayBuffer(44 + n * 2)
  const v = new DataView(buf)
  const w = (o: number, s: string) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)))
  w(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); w(8, 'WAVE'); w(12, 'fmt ')
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true)
  v.setUint32(24, sr, true); v.setUint32(28, sr * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true)
  w(36, 'data'); v.setUint32(40, n * 2, true)
  for (let i = 0; i < n; i++) {
    const t = i / sr
    const env = Math.min(1, t * 8) * Math.min(1, (secs - t) * 8)
    v.setInt16(44 + i * 2, Math.sin(2 * Math.PI * (220 + 40 * Math.sin(t * 3)) * t) * 9000 * env, true)
  }
  const url = URL.createObjectURL(new Blob([buf], { type: 'audio/wav' }))
  memories.slice(0, 2).forEach(m => { m.voiceNote = url })
}
