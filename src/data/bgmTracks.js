/**
 * Persona 5 BGM track list.
 * Place matching .mp3 files in public/audio/ to play official audio files automatically,
 * or load local audio files directly via the player's "Load Audio" button.
 * When no MP3 file is present, the player falls back to a Web Audio acid-jazz synth loop.
 */
export const BGM_TRACKS = [
  {
    id: 'phantom-anthem',
    code: '01',
    title: 'Phantom Theme',
    artist: 'The Phantom Thieves',
    scene: 'Main Theme — Intro & Portfolio',
    bpm: 120,
    audioUrl: '/audio/phantom-anthem.mp3?v=2',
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
  {
    id: 'wake-up',
    code: '03',
    title: 'Wake Up, Get Up, Get Out There',
    artist: 'Shoji Meguro / Lyn',
    scene: 'Phantom Opening',
    bpm: 118,
    audioUrl: '/audio/wake-up.mp3',
    synth: {
      // Fm9 -> Bb13 -> Ebmaj7 -> C7#9 upbeat acid-jazz funk
      chords: [
        [349.23, 415.3, 523.25, 622.25],
        [293.66, 415.3, 466.16, 622.25],
        [311.13, 392.0, 466.16, 587.33],
        [261.63, 329.63, 466.16, 622.25],
      ],
      bass: [174.61, 116.54, 155.56, 130.81],
      melody: [622.25, 698.46, 783.99, 698.46, 622.25, 587.33, 622.25, 523.25],
      leadWave: 'sawtooth',
      padWave: 'triangle',
    },
  },
  {
    id: 'last-surprise',
    code: '04',
    title: 'Last Surprise',
    artist: 'Shoji Meguro / Lyn',
    scene: 'Ambush Battle Groove',
    bpm: 112,
    audioUrl: '/audio/last-surprise.mp3',
    synth: {
      // Cm9 -> Fm9 -> Bb13 -> G7alt disco-funk jazz
      chords: [
        [261.63, 311.13, 392.0, 466.16, 587.33],
        [349.23, 415.3, 523.25, 622.25],
        [293.66, 415.3, 466.16, 587.33],
        [246.94, 349.23, 415.3, 523.25],
      ],
      bass: [130.81, 174.61, 116.54, 98.0],
      melody: [587.33, 622.25, 698.46, 587.33, 523.25, 466.16, 523.25, 587.33],
      leadWave: 'triangle',
      padWave: 'triangle',
    },
  },
  {
    id: 'life-will-change',
    code: '05',
    title: 'Life Will Change',
    artist: 'Shoji Meguro / Lyn',
    scene: 'Calling Card Heist',
    bpm: 124,
    audioUrl: '/audio/life-will-change.mp3',
    synth: {
      // Em7 -> Cmaj7 -> Am7 -> B7 driving heist groove
      chords: [
        [329.63, 392.0, 493.88, 587.33],
        [261.63, 329.63, 392.0, 493.88],
        [220.0, 261.63, 329.63, 392.0],
        [246.94, 311.13, 369.99, 440.0],
      ],
      bass: [164.81, 130.81, 110.0, 123.47],
      melody: [659.25, 783.99, 739.99, 659.25, 587.33, 659.25, 739.99, 783.99],
      leadWave: 'sawtooth',
      padWave: 'triangle',
    },
  },
  {
    id: 'tokyo-daylight',
    code: '06',
    title: 'Tokyo Daylight',
    artist: 'Shoji Meguro',
    scene: 'City Stroll',
    bpm: 108,
    audioUrl: '/audio/tokyo-daylight.mp3',
    synth: {
      // Fmaj9 -> Em7 -> Dm9 -> Cmaj9 bright daytime jazz
      chords: [
        [349.23, 440.0, 523.25, 659.25],
        [329.63, 392.0, 493.88, 587.33],
        [293.66, 349.23, 440.0, 523.25],
        [261.63, 329.63, 392.0, 493.88],
      ],
      bass: [174.61, 164.81, 146.83, 130.81],
      melody: [659.25, 587.33, 659.25, 783.99, 698.46, 659.25, 587.33, 523.25],
      leadWave: 'sine',
      padWave: 'sine',
    },
  },
]
