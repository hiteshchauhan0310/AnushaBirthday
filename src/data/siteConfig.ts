/** Every line of copy and every timing in the experience. Edit freely. */

export const siteConfig = {
  recipient: 'Anusha',

  gate: {
    kicker: '',
    titleLines: ['Happiest Birthday,', 'Anusha'],
    cta: 'Enter experience',
    note: 'Best with sound on. Headphones if you have them.',
  },

  /** Scene 01 */
  candle: {
    lines: ['Today is not an ordinary day...', 'Someone very special deserves something extraordinary.'],
    countdownFrom: 3,
    wishLine: 'Make a wish. A real one.',
    promptLine: 'Now, blow the candles.',
    count: 5,
  },

  /** Scene 03 */
  theatre: {
    lines: ['Okay, sit back and hold your breath...', 'Something beautiful is about to happen.'],
    continueLabel: 'Continue',
  },

  /** Scene 08 */
  finale: {
    title: 'Happy Birthday, Anusha.',
    subtitle: 'May life always surprise you with beautiful things.',
    closing: 'Okay, that is the whole thing. Go and have cake.',
    replayLabel: 'Watch it again',
  },

  letterScene: {
    intro: 'One more thing.',
    openLabel: 'Open the letter',
    replayLabel: 'Read it again',
  },

  /** Typographic interlude between the film and the cards. Replace with your own lines. */
  interlude: {
    lines: ['I went through a lot of your pictures to put this together.', 'Honestly, it made me smile the whole time.', 'So here is a little something for your day.'],
  },

  /** Shown under the finale. Leave empty to hide. */
  from: '',

  /** The voice-note scene (only shown if the file exists). */
  voice: {
    heading: 'Listen.',
    sub: 'One voice note, just for you. Headphones if you can.',
    idleLine: 'Press play. There is a small tune first.',
    tuneLine: 'A small tune first...',
    playingLine: 'Playing',
  },

  cardsScene: {
    heading: 'The Collection',
    sub: 'Ten pictures, kept like cards. Tilt them. Turn them over.',
  },

  /** Seconds. Multiply everything by `speed` to globally slow down or speed up the intro. */
  durations: {
    speed: 1,
    cakeReveal: 3.2,
    cameraDolly: 11,
    captionHold: 3.4,
    extinguish: 3.8,
    darknessFlight: 8,
    curtainOpen: 5.5,
    theatreHoldBeforeOpen: 1.6,
  },
} as const

/**
 * THE LETTER.
 * Replace the lines below with your own writing. Each string is one paragraph.
 * ANUSHA_BIRTHDAY_LETTER is the placeholder marker the experience looks for.
 */
export const ANUSHA_BIRTHDAY_LETTER: string[] = [
  'Hey Anusha,',
  'Happiest birthday! I wanted to make your day a little extra special, so I made this for you.',
  'I went through a lot of your pictures while putting it together, and it made me smile. You always seem to be in the middle of something fun, with people laughing around you.',
  'I hope today is full of cake, good food and people who make you happy. And I hope this year brings you everything you have been wishing for.',
  'Thanks for being such a good friend. Do not forget to listen to the voice note.',
  'Enjoy your day!',
]
export const LETTER_SIGNATURE = 'Hitesh Chauhan'
