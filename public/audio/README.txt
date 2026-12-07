Persona 5 BGM Audio Folder

The player has two tracks, listed in src/data/bgmTracks.js:
- phantom-anthem.mp3
- beneath-the-mask.mp3

To add a track, put the MP3 here, add an entry to BGM_TRACKS with its audioUrl, and measure its
loudness (LUFS) for the `loudness` field so it plays as loud as the others.
If a file is missing, the player plays a built-in Web Audio synth preview instead.
