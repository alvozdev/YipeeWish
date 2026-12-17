// Original recordings synthesized solely from oscillator/noise code in render.py.
// Existing tracks, IDs, defaults, and recipient UI remain unchanged.
import type { Track } from './music';
const original = 'Original composition and synthesized recording by YippeeWish.';
export const SECOND_STUDIO_TRACKS: Track[] = [
  { id: 'mirrorball', label: 'Mirrorball · disco', mood: 'party', bpm: 122, loopBeats: 32, asset: '/audio/mirrorball.mp3', source: original, build: () => [] },
  { id: 'woodland-postcard', label: 'Woodland Postcard · acoustic folk', mood: 'tender', bpm: 111, loopBeats: 24, asset: '/audio/woodland-postcard.mp3', source: original, build: () => [] },
  { id: 'velvet-room', label: 'Velvet Room · neo-soul', mood: 'romantic', bpm: 84, loopBeats: 32, asset: '/audio/velvet-room.mp3', source: original, build: () => [] },
  { id: 'snow-globe', label: 'Snow Globe · holiday celesta', mood: 'festive', bpm: 118, loopBeats: 24, asset: '/audio/snow-globe.mp3', source: original, build: () => [] },
  { id: 'silver-screen', label: 'Silver Screen · cinematic strings', mood: 'tender', bpm: 74, loopBeats: 32, asset: '/audio/silver-screen.mp3', source: original, build: () => [] },
  { id: 'after-hours-trio', label: 'After Hours Trio · jazz', mood: 'calm', bpm: 142, loopBeats: 32, asset: '/audio/after-hours-trio.mp3', source: original, build: () => [] },
  { id: 'neon-letter', label: 'Neon Letter · electropop', mood: 'happy', bpm: 108, loopBeats: 32, asset: '/audio/neon-letter.mp3', source: original, build: () => [] },
  { id: 'mango-sunrise', label: 'Mango Sunrise · Afro-Cuban groove', mood: 'playful', bpm: 104, loopBeats: 32, asset: '/audio/mango-sunrise.mp3', source: original, build: () => [] },
];
