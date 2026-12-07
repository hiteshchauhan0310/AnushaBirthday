export type CardCategory =
  | 'Golden Memories'
  | 'Little Adventures'
  | 'Unforgettable Moments'
  | 'Beautiful Chaos'
  | 'A Few More'
  | 'Words That Matter'

export interface Memory {
  id: string
  order: number
  title: string
  description?: string
  /** Path under /public, e.g. /memories/photos/photo-01.webp */
  image?: string
  /** Optional video. A memory can be video only. */
  video?: string
  voiceNote?: string
  date?: string
  message?: string
  chapter: CardCategory
  /** Focal point for cropping, CSS object-position. Portraits default to the top. */
  focus?: string
  /** width / height */
  aspect: number
}

export type CardStyle = 'gilded' | 'noir' | 'rose' | 'prism' | 'ivory' | 'violet'
export type Rarity = 'Gilded' | 'Rare' | 'Radiant' | 'Singular'

export interface CardConfig {
  memoryId: string
  category: CardCategory
  style: CardStyle
  rarity: Rarity
  title?: string
  message: string
}

export interface Chapter {
  id: string
  label: string
  /** DOM id of the section, used by the progress indicator */
  anchor: string
  optional?: boolean
}

export interface VoiceNoteRef {
  memoryId: string
  src: string
  title: string
}
