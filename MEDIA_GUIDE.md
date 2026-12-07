# Media Guide

Everything the experience shows or plays is configured in **`src/data/memories.ts`**. You never edit a React component to add media.

## Folder layout

```
public/memories/
  photos/       photo-01.webp, photo-02.webp ...   (+ optional photo-01-thumb.webp)
  videos/       video-01.mp4 ...
  voice-notes/  voice-01.mp3 ...
  music/        background.mp3, letter.mp3
```

## Naming convention

`photo-NN.webp`, `video-NN.mp4`, `voice-NN.mp3`. Two digits, in the order you want them to appear. Lowercase, no spaces.

## Fastest way: drop raw files into `media/`

1. Put photos (`.jpg/.jpeg/.png/.heic`) and videos (`.mp4/.mov`) into the project-root `media/` folder.
2. Run `npm run media`. It rotates by EXIF, resizes photos to 1800px WebP, creates thumbnails, copies videos to `public/memories/videos`, and writes `src/data/mediaManifest.json` (used for correct aspect ratios).
3. Reorder, retitle, or move entries in `src/data/memories.ts`.

> The 18 photos and 9 videos you supplied are already processed this way.

## Adding or editing a memory

```ts
photo(5, 'Little Adventures', {
  title: 'The lotus pond',
  description: 'A short caption.',
  date: 'August 2025',
  message: 'A personal line shown under the photo.',
  voiceNote: '/memories/voice-notes/voice-05.mp3',
})
```

`photo(n, chapter)` points at `photo-0n.webp`; `video(n, chapter)` at `video-0n.mp4`. Order in the array is the order in the film. Chapters: Golden Memories, Little Adventures, Unforgettable Moments, Beautiful Chaos, Favourite Photographs (headings and one-liners live in `memoryChapters`).

For a fully custom entry write the object by hand (`id`, `order`, `title`, `image`, `video`, `voiceNote`, `date`, `message`, `chapter`, `aspect`, `focus`). `focus` is a CSS `object-position` for cropping (e.g. `'50% 20%'` keeps faces in frame).

## Voice note (the one personal recording)

Put the recording in `media/` (any of `.opus .ogg .m4a .mp3 .wav`, or a picture-less `.mp4` exported from WhatsApp) and run `npm run media`. It is converted to `public/memories/voice-notes/voice-01.mp3` (mono, 96 kbps, plays everywhere including iPhones). The "Listen" scene appears automatically when that file exists. Pressing play rings a music-box Happy Birthday first (synthesised, `audioConfig.birthdayTune`), fades in a slow soothing bed quietly underneath, then the note begins; afterwards the main score returns. Replace the bed with your own file at `public/memories/music/soothing.mp3` if you like.

## Per-memory voice notes (optional)

1. Export as MP3/M4A, mono is fine, 64-128 kbps.
2. Save as `public/memories/voice-notes/voice-NN.mp3`.
3. Add `voiceNote: '/memories/voice-notes/voice-NN.mp3'` to the memory. A "Hear this one" button appears on that memory, ducks the music, and shows the visualiser.
4. Optional "play all" queue order: `voiceNoteOrder` in `src/data/audioConfig.ts` (list of memory ids).

Levels (music 18%, ducked 5%, voice 95%, attack/release times) are in `audioConfig.ts`.

## Videos

H.264 MP4, ideally under 20 MB each, portrait or landscape (set `aspect` for landscape). Videos never autoplay; only one plays at a time; music ducks while they play.

## Music

`public/memories/music/background.mp3` (loops through the film and finale) and `letter.mp3` (crossfades in during the letter). If a file is missing a soft generated pad plays instead.

## Collectible cards

`cards` in `memories.ts`: order = deck order. Each has `memoryId`, `category`, `style` (`gilded | noir | rose | prism | ivory | violet`), `rarity`, and the `message` printed on the back. Replace the placeholder messages.

## The letter

`ANUSHA_BIRTHDAY_LETTER` in `src/data/siteConfig.ts`: an array of paragraphs. Signature in `LETTER_SIGNATURE`.

## Missing files

Never a broken image: a composed placeholder is shown, and a console report (`[media] ...`) lists every configured file that cannot be fetched.

## Assets still needed

- Voice notes (none supplied yet)
- Background music + letter music (optional; generated pad until then)
- Real titles, captions, dates and card messages
- The final letter text

## Stable numbering (`media-lock.json`)
`npm run media` remembers which source file is which number in `media-lock.json`. New files are appended as the next `photo-NN` / `video-NN`, so existing entries in `memories.ts` never shift. Delete a line from the lock only if you remove that source file on purpose.

## Interlude, voice scene and finale signature
- `siteConfig.interlude.lines`: the three lines shown between the film and the cards.
- The "Listen." scene appears automatically once any memory has a `voiceNote` (order from `audioConfig.voiceNoteOrder`).
- `siteConfig.from`: optional sign-off.
