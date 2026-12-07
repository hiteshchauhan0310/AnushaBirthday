import { asset } from '../utils/asset'
/** Audio levels are 0..1. All of them are safe to tweak. */
export const audioConfig = {
  masterVolume: 1,
  /** Background music while exploring (15-20% is a gentle bed). */
  musicVolume: 0.3,
  /** Music level while a voice note or video with sound is playing. */
  duckedMusicVolume: 0.09,
  /** Voice notes sit loud and clear (85-100%). */
  voiceVolume: 0.95,

  /** Seconds */
  duckAttack: 0.35,
  duckRelease: 2.2,
  fadeIn: 3,
  crossfade: 2.5,
  /** Allow two voice notes at once. Off by default. */
  allowVoiceOverlap: false,

  /**
   * Music tracks. Drop files into public/memories/music/ and list them here.
   * If the file is missing, a soft generative pad plays instead so the
   * experience never feels silent.
   */
  music: {
    cinematic: asset('memories/music/background.mp3'),
    letter: asset('memories/music/letter.mp3'),
    /** Slow, soothing bed that plays quietly under the voice note. */
    voice: asset('memories/music/soothing.mp3'),
  },

  /**
   * THE VOICE NOTE. The one personal recording. Drop the file in public/memories/voice-notes/
   * (or put it in media/ and run `npm run media`). The "Listen" scene only appears when this file exists.
   */
  voiceNote: {
    src: asset('memories/voice-notes/voice-01.mp3'),
    title: 'A voice note for you',
    /** Play a soft music-box Happy Birthday before the note begins. */
    birthdayTune: true,
  },

  /** Music-box Happy Birthday (synthesised, no file needed). */
  birthdayTune: { volume: 0.5, bpm: 112, pauseAfterMs: 900 },

  /**
   * Voice notes in playback order for the "Play all" queue.
   * Each entry points at a memory id. The file path comes from memory.voiceNote,
   * or can be set here directly.
   */
  voiceNoteOrder: [] as string[],

  /** Candle blow detection via microphone */
  blow: {
    /** RMS level (0..1) needed above the noise floor */
    threshold: 0.075,
    /** How many ms of sustained breath are needed */
    sustainMs: 240,
    /** Ratio of low-frequency energy that makes it "breath" rather than speech */
    lowBandRatio: 0.55,
  },
}
export type AudioConfig = typeof audioConfig
