// Converts everything in ./media into optimised files under public/memories and
// writes src/data/mediaManifest.json. Numbering is STABLE: media-lock.json remembers
// which source file is photo-NN / video-NN, so adding files only appends new numbers.
import sharp from 'sharp'
import fs from 'node:fs'
import path from 'node:path'

import { spawnSync as _sp } from 'node:child_process'
import { createRequire as _cr } from 'node:module'
const _ff = _cr(import.meta.url)('ffmpeg-static')
/** WhatsApp sometimes exports voice notes as .mp4 with no picture. Those are audio, not video. */
const hasVideoStream = f => /Video:/.test(_sp(_ff, ['-i', f], { encoding: 'utf8' }).stderr ?? '')

const SRC = path.resolve('media')
const OUT = path.resolve('public/memories')
const LOCK = path.resolve('media-lock.json')
const lock = fs.existsSync(LOCK) ? JSON.parse(fs.readFileSync(LOCK, 'utf8')) : { photos: [], videos: [] }
const collator = new Intl.Collator('en', { numeric: true })
const files = fs.readdirSync(SRC)
const audioOnlyMp4 = files.filter(f => /.(mp4|mov)$/i.test(f) && !hasVideoStream(path.join(SRC, f)))
const pick = re => files.filter(f => re.test(f) && !audioOnlyMp4.includes(f)).sort(collator.compare)
for (const [key, re] of [['photos', /\.(jpe?g|png|webp|heic)$/i], ['videos', /\.(mp4|mov|webm)$/i]]) {
  const have = new Set(lock[key])
  for (const f of pick(re)) if (!have.has(f)) lock[key].push(f)
  lock[key] = lock[key].filter(f => files.includes(f) && !audioOnlyMp4.includes(f))
}
fs.writeFileSync(LOCK, JSON.stringify(lock, null, 2))

const pad = n => String(n).padStart(2, '0')
const manifest = { photos: [], videos: [] }
for (const [i, f] of lock.photos.entries()) {
  const base = `photo-${pad(i + 1)}`
  const img = sharp(path.join(SRC, f)).rotate()
  const meta = await img.clone().resize({ width: 1400, height: 1400, fit: 'inside', withoutEnlargement: true }).webp({ quality: 80 }).toFile(path.join(OUT, 'photos', `${base}.webp`))
  await sharp(path.join(SRC, f)).rotate().resize({ width: 640, height: 640, fit: 'inside' }).webp({ quality: 70 }).toFile(path.join(OUT, 'photos', `${base}-thumb.webp`))
  manifest.photos.push({ file: `${base}.webp`, w: meta.width, h: meta.height, source: f })
}
for (const [i, f] of lock.videos.entries()) {
  const name = `video-${pad(i + 1)}.mp4`
  fs.copyFileSync(path.join(SRC, f), path.join(OUT, 'videos', name))
  manifest.videos.push({ file: name, source: f })
}
fs.writeFileSync('src/data/mediaManifest.json', JSON.stringify(manifest, null, 2))
console.log(`photos: ${lock.photos.length}, videos: ${lock.videos.length}`)

// ---- audio + video posters (ffmpeg-static) ----
import { spawnSync } from 'node:child_process'
import { createRequire } from 'node:module'
const ffmpeg = createRequire(import.meta.url)('ffmpeg-static')
const run = args => spawnSync(ffmpeg, ['-y', '-loglevel', 'error', ...args], { stdio: 'inherit' })

// video poster frames, so videos never open as a black rectangle
for (const [i, f] of lock.videos.entries()) {
  const out = path.join(OUT, 'videos', `video-${pad(i + 1)}.jpg`)
  run(['-ss', '0.4', '-i', path.join(SRC, f), '-frames:v', '1', '-vf', 'scale=720:-2', '-q:v', '4', out])
}

// the voice note: first audio file found in ./media becomes voice-01.mp3 (browser-safe)
const audioFiles = files.filter(f => /\.(opus|ogg|oga|m4a|aac|mp3|wav|waptt|amr|3gp|flac)$/i.test(f) || audioOnlyMp4.includes(f)).sort(collator.compare)
if (audioFiles.length) {
  const src = path.join(SRC, audioFiles[0])
  const dest = path.join(OUT, 'voice-notes', 'voice-01.mp3')
  run(['-i', src, '-vn', '-ac', '1', '-ar', '44100', '-b:a', '96k', dest])
  console.log(`voice note: ${audioFiles[0]} -> public/memories/voice-notes/voice-01.mp3`)
  if (audioFiles.length > 1) console.log(`(only the first audio file is used; ignored: ${audioFiles.slice(1).join(', ')})`)
} else {
  console.log('voice note: none found in ./media (put the recording there and run npm run media again)')
}
