/**
 * MEMORIES: the single source of truth for every photo, video and voice note.
 *
 * To add media: drop the file into public/memories/{photos|videos|voice-notes},
 * then edit/add an entry below. Nothing else needs to change.
 * See MEDIA_GUIDE.md for the naming convention.
 *
 * Titles, descriptions, dates and messages below are neutral placeholders.
 * Nothing here is a real memory until you write it.
 */
import type { CardCategory, CardConfig, Memory } from '../types'
import manifest from './mediaManifest.json'
import { asset } from '../utils/asset'

export const toRoman = (n: number) => {
  const map: [number, string][] = [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']]
  let out = ''
  for (const [v, r] of map) while (n >= v) { out += r; n -= v }
  return out
}

type Extras = Partial<Pick<Memory, 'title' | 'description' | 'date' | 'message' | 'voiceNote' | 'focus'>>

const photoAspect = (n: number) => {
  const p = manifest.photos[n - 1]
  return p ? p.w / p.h : 0.75
}
const pad = (n: number) => String(n).padStart(2, '0')

/**
 * The words. Photos have NO headings. A few get one short, friendly line; the rest are left to speak for themselves.
 * Add or remove a line for any memory id. Rewrite freely.
 */
const COPY: Record<string, { message?: string }> = {
  'photo-01': { message: 'You and the lotus pond. Peaceful.' },
  'photo-02': { message: 'That smile, though.' },
  'photo-04': { message: 'The peace sign never gets old.' },
  'photo-05': { message: 'Matching vibes.' },
  'photo-06': { message: 'Hide and seek, but make it fashion.' },
  'photo-11': { message: 'This one is my favourite.' },
  'photo-14': { message: 'Mirror selfie champion.' },
  'photo-17': { message: 'Good night out.' },
  'photo-18': { message: 'The squad.' },
  'photo-22': { message: 'Squeezed into a lift for this one.' },
  'photo-24': { message: 'Heart hands, always.' },
  'photo-29': { message: 'Napping champion.' },
  'video-01': { message: 'Sound on, if you can.' },
}

let counter = 0
const photo = (n: number, chapter: CardCategory, extra: Extras = {}): Memory => {
  const order = ++counter
  const aspect = photoAspect(n)
  return {
    id: `photo-${pad(n)}`,
    order,
    title: '',
    message: COPY[`photo-${pad(n)}`]?.message,
    image: asset(`memories/photos/photo-${pad(n)}.webp`),
    chapter,
    aspect,
    focus: aspect < 1 ? '50% 22%' : '50% 35%',
    ...extra,
  }
}
const video = (n: number, chapter: CardCategory, extra: Extras = {}): Memory => {
  const order = ++counter
  return {
    id: `video-${pad(n)}`,
    order,
    title: '',
    message: COPY[`video-${pad(n)}`]?.message,
    video: asset(`memories/videos/video-${pad(n)}.mp4`),
    chapter,
    aspect: 9 / 16,
    ...extra,
  }
}

export const memories: Memory[] = [
  // Golden Memories
  photo(1, 'Golden Memories'),
  photo(2, 'Golden Memories'),
  video(1, 'Golden Memories'),
  photo(3, 'Golden Memories'),
  photo(4, 'Golden Memories'),
  photo(19, 'Golden Memories'),
  photo(20, 'Golden Memories'),
  video(2, 'Golden Memories'),
  // Little Adventures
  photo(5, 'Little Adventures'),
  photo(6, 'Little Adventures'),
  photo(23, 'Little Adventures'),
  photo(24, 'Little Adventures'),
  video(3, 'Little Adventures'),
  photo(7, 'Little Adventures'),
  photo(8, 'Little Adventures'),
  photo(21, 'Little Adventures'),
  video(4, 'Little Adventures'),
  // Unforgettable Moments
  photo(9, 'Unforgettable Moments'),
  photo(10, 'Unforgettable Moments'),
  video(5, 'Unforgettable Moments'),
  photo(11, 'Unforgettable Moments'),
  photo(12, 'Unforgettable Moments'),
  photo(25, 'Unforgettable Moments'),
  photo(26, 'Unforgettable Moments'),
  photo(27, 'Unforgettable Moments'),
  photo(28, 'Unforgettable Moments'),
  // Beautiful Chaos
  photo(13, 'Beautiful Chaos'),
  photo(14, 'Beautiful Chaos'),
  photo(15, 'Beautiful Chaos'),
  video(6, 'Beautiful Chaos'),
  video(7, 'Beautiful Chaos'),
  photo(16, 'Beautiful Chaos'),
  photo(22, 'Beautiful Chaos'),
  photo(29, 'Beautiful Chaos'),
  // A Few More
  photo(17, 'A Few More'),
  photo(18, 'A Few More'),
  video(8, 'A Few More'),
  video(9, 'A Few More'),
]

/** Chapter order and the title card copy that introduces each group in the film. */
export const memoryChapters: { category: CardCategory; heading: string; line: string }[] = [
  { category: 'Golden Memories', heading: 'Golden Memories', line: 'A few good ones to start with.' },
  { category: 'Little Adventures', heading: 'Little Adventures', line: 'Out and about.' },
  { category: 'Unforgettable Moments', heading: 'Unforgettable Moments', line: 'Days worth remembering.' },
  { category: 'Beautiful Chaos', heading: 'Beautiful Chaos', line: 'No plan, still good.' },
  { category: 'A Few More', heading: 'A Few More', line: 'Just a few more good ones.' },
]

/**
 * COLLECTIBLE CARDS: order here is the order in the deck.
 * `memoryId` must match an id above. `style` picks the card finish.
 */
export const cards: CardConfig[] = [
  { memoryId: 'photo-11', category: 'Golden Memories', style: 'gilded', rarity: 'Singular', message: 'Hope this year is a really good one.' },
  { memoryId: 'photo-02', category: 'A Few More', style: 'rose', rarity: 'Radiant', message: 'Keep smiling like this.' },
  { memoryId: 'photo-01', category: 'Little Adventures', style: 'ivory', rarity: 'Rare', message: 'Here is to more good days.' },
  { memoryId: 'photo-09', category: 'Beautiful Chaos', style: 'violet', rarity: 'Radiant', message: 'Always a good time with you.' },
  { memoryId: 'photo-13', category: 'Unforgettable Moments', style: 'noir', rarity: 'Gilded', message: 'Dressed up and having fun. Perfect.' },
  { memoryId: 'photo-04', category: 'Words That Matter', style: 'violet', rarity: 'Rare', message: 'Really glad we are friends.' },
  { memoryId: 'photo-17', category: 'A Few More', style: 'gilded', rarity: 'Rare', message: 'More nights like this, please.' },
  { memoryId: 'photo-18', category: 'Beautiful Chaos', style: 'noir', rarity: 'Singular', message: 'The best kind of chaos.' },
  { memoryId: 'photo-24', category: 'Little Adventures', style: 'rose', rarity: 'Radiant', message: 'Make today completely yours.' },
  { memoryId: 'photo-23', category: 'Words That Matter', style: 'ivory', rarity: 'Gilded', message: 'Eat cake. Have fun.' },
]

export const memoryById = (id: string) => memories.find(m => m.id === id)
