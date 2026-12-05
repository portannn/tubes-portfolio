/**
 * Persona 5 BGM track list.
 * Place matching .mp3 files in public/audio/ to play official audio files automatically,
 * or load local audio files directly via the player's "Load Audio" button.
 * When no MP3 file is present, the player falls back to a Web Audio acid-jazz synth loop.
 *
 * `loudness` is the file's measured integrated loudness in LUFS. The player turns every file down
 * to BGM_TARGET_LUFS, so all tracks sound equally loud; a file without a measurement is assumed to
 * be UNMEASURED_LUFS (a typical commercial master). Measure a new file before adding it.
 */

/** Track that plays when the site opens. */
export const DEFAULT_TRACK_ID = 'beneath-the-mask'

/** Loudness of every MP3 at 100% volume. */
export const BGM_TARGET_LUFS = -24
/** Assumed loudness of a file that was not measured (local files, new MP3s). */
export const UNMEASURED_LUFS = -12

export const BGM_TRACKS = [
  {
    id: 'phantom-anthem',
    code: '01',
    title: 'Phantom Theme',
    artist: 'The Phantom Thieves',
    scene: 'Main Theme — Intro & Portfolio',
    bpm: 120,
    audioUrl: '/audio/phantom-anthem.mp3?v=2',
    loudness: -20.6,
    synth: {
      chords: [
        [293.66, 349.23, 440.0, 523.25],
        [261.63, 329.63, 392.0, 493.88],
        [220.0, 261.63, 329.63, 392.0],
        [246.94, 311.13, 369.99, 440.0],
      ],
      bass: [146.83, 130.81, 110.0, 123.47],
      melody: [587.33, 659.25, 698.46, 659.25, 587.33, 523.25, 587.33, 659.25],
      leadWave: 'sawtooth',
      padWave: 'triangle',
    },
  },
  {
    id: 'beneath-the-mask',
    code: '02',
    title: 'Beneath the Mask',
    artist: 'Shoji Meguro / Lyn',
    scene: 'Rainy Night Lounge',
    bpm: 84,
    audioUrl: '/audio/beneath-the-mask.mp3',
    loudness: -11.2,
    synth: {
      // Dm9 -> G13 -> Cmaj9 -> A7alt acid-jazz chill progression (Hz)
      chords: [
        [293.66, 349.23, 440.0, 523.25, 659.25],
        [246.94, 349.23, 440.0, 659.25],
        [261.63, 329.63, 392.0, 493.88, 587.33],
        [220.0, 277.18, 392.0, 523.25],
      ],
      bass: [146.83, 196.0, 130.81, 110.0],
      melody: [659.25, 587.33, 523.25, 440.0, 523.25, 587.33, 493.88, 440.0],
      leadWave: 'triangle',
      padWave: 'sine',
    },
  },
]
