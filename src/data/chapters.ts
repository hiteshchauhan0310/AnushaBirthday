import type { Chapter } from '../types'

/** The progress rail and scene anchors. `optional` scenes only appear in the rail if they exist on the page. */
export const chapters: Chapter[] = [
  { id: 'opening', label: 'The Cake', anchor: 'scene-opening' },
  { id: 'memories', label: 'The Film', anchor: 'scene-memories' },
  { id: 'cards', label: 'The Collection', anchor: 'scene-cards' },
  { id: 'voice', label: 'The Voice', anchor: 'scene-voice', optional: true },
  { id: 'letter', label: 'The Letter', anchor: 'scene-letter' },
  { id: 'finale', label: 'The Night', anchor: 'scene-finale' },
]
export const anchorOf = (id: string) => chapters.find(c => c.id === id)!.anchor
