/**
 * Built-in music, with original arrangements synthesized using Web Audio and
 * individually vetted recordings from the public domain.
 *
 * Every track is either an original composition written for YippeeWish or a
 * public-domain melody (traditional or composer died > 100 years ago) in our
 * own arrangement, or a recording distributed under its own documented licence.
 * The same music engine supplies the preview and the
 * audio track muxed into MP4 exports. See docs/LICENSES.md#music.
 */

import { renderRecorded } from './recorded-music';
import { STUDIO_TRACKS } from './studio-music';
import { SECOND_STUDIO_TRACKS } from './studio-music-batch-two';
import { CURATED_RECORDING_TRACKS } from './curated-recordings';

export interface Track {
  id: string;
  /** English label; UI translates via i18n key music.<id>. */
  label: string;
  mood: 'happy' | 'party' | 'tender' | 'festive' | 'calm' | 'romantic' | 'playful';
  bpm: number;
  source: string;
  build: () => Note[];
  /** Optional same-origin asset from the individually licensed catalogue. */
  asset?: string;
  /** Length of one synth loop in beats. */
  loopBeats: number;
}

export type Voice = 'box' | 'pluck' | 'pad' | 'bass' | 'bell' | 'kick' | 'clap' | 'hat' | 'piano'
  | 'felt' | 'nylon' | 'rhodes' | 'upright' | 'chank' | 'bowed' | 'glass' | 'pizz' | 'reed'
  | 'brush' | 'brush-snare' | 'rim' | 'soft-kick';
export interface Note {
  /** Beat position. */
  b: number;
  /** MIDI note (ignored for drums). */
  n: number;
  /** Duration in beats. */
  d: number;
  v: Voice;
  vel?: number;
}

const NOTE_IDX: Record<string, number> = { C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4, F: 5, 'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11 };
export function midi(name: string): number {
  const m = name.match(/^([A-G][#b]?)(-?\d)$/);
  if (!m) throw new Error(`bad note ${name}`);
  return 12 * (Number(m[2]) + 1) + NOTE_IDX[m[1]];
}

/** Parse "G4:.75 G4:.25 A4:1 R:1" into notes. R = rest. */
function melody(src: string, voice: Voice, start = 0, transpose = 0, vel = 0.9): Note[] {
  const out: Note[] = [];
  let b = start;
  for (const tok of src.trim().split(/\s+/)) {
    const [name, dur] = tok.split(':');
    const d = Number(dur);
    if (name !== 'R') out.push({ b, n: midi(name) + transpose, d, v: voice, vel });
    b += d;
  }
  return out;
}

/** Chord progression helper: each chord lasts `beats`; arpeggiate with a pattern. */
function arp(chords: string[][], beats: number, voice: Voice, pattern: number[], step = 0.5, vel = 0.55): Note[] {
  const out: Note[] = [];
  chords.forEach((ch, ci) => {
    const notes = ch.map(midi);
    for (let i = 0; i * step < beats; i++) {
      const idx = pattern[i % pattern.length];
      const n = notes[idx % notes.length] + (idx >= notes.length ? 12 : 0);
      out.push({ b: ci * beats + i * step, n, d: step * 1.6, v: voice, vel });
    }
  });
  return out;
}

function bassLine(roots: string[], beats: number, vel = 0.6): Note[] {
  return roots.flatMap((r, i) => [
    { b: i * beats, n: midi(r), d: beats / 2, v: 'bass' as Voice, vel },
    { b: i * beats + beats / 2, n: midi(r), d: beats / 2, v: 'bass' as Voice, vel: vel * 0.8 },
  ]);
}

function drums(bars: number, kind: 'four' | 'pop' = 'four'): Note[] {
  const out: Note[] = [];
  for (let bar = 0; bar < bars; bar++) {
    for (let q = 0; q < 4; q++) {
      const b = bar * 4 + q;
      if (kind === 'four' || q % 2 === 0) out.push({ b, n: 36, d: 0.5, v: 'kick', vel: 0.9 });
      if (q % 2 === 1) out.push({ b, n: 0, d: 0.3, v: 'clap', vel: 0.55 });
      out.push({ b: b + 0.5, n: 0, d: 0.1, v: 'hat', vel: 0.3 });
    }
  }
  return out;
}

const C_POP = [['C4', 'E4', 'G4'], ['G3', 'B3', 'D4'], ['A3', 'C4', 'E4'], ['F3', 'A3', 'C4']];

export const TRACKS: Track[] = [
  {
    id: 'happy-birthday',
    label: 'Happy Birthday (music box)',
    mood: 'happy',
    bpm: 100,
    loopBeats: 26,
    source: 'Traditional melody, public domain (US: Rupa Marya v. Warner/Chappell, 2016). Arrangement © YippeeWish.',
    build: () => [
      ...melody(
        'R:1 G4:.75 G4:.25 A4:1 G4:1 C5:1 B4:2 G4:.75 G4:.25 A4:1 G4:1 D5:1 C5:2 G4:.75 G4:.25 G5:1 E5:1 C5:1 B4:1 A4:2 F5:.75 F5:.25 E5:1 C5:1 D5:1 C5:3',
        'box', 0, 12,
      ),
      ...arp([['C4', 'E4', 'G4'], ['G3', 'B3', 'D4'], ['C4', 'E4', 'G4'], ['F3', 'A3', 'C4'], ['C4', 'E4', 'G4'], ['G3', 'B3', 'F4'], ['C4', 'E4', 'G4'], ['C4', 'E4', 'G4']], 3.25, 'pluck', [0, 1, 2, 1], 0.5, 0.25),
    ],
  },
  {
    id: 'jingle-bells',
    label: 'Jingle Bells (sleigh bells)',
    mood: 'festive',
    bpm: 132,
    loopBeats: 32,
    source: 'James Lord Pierpont, 1857 — public domain. Arrangement © YippeeWish.',
    build: () => [
      ...melody(
        'E4:1 E4:1 E4:2 E4:1 E4:1 E4:2 E4:1 G4:1 C4:1.5 D4:.5 E4:4 F4:1 F4:1 F4:1.5 F4:.5 F4:1 E4:1 E4:1 E4:.5 E4:.5 E4:1 D4:1 D4:1 E4:1 D4:2 G4:2',
        'bell', 0, 12,
      ),
      ...bassLine(['C3', 'C3', 'C3', 'C3', 'F2', 'C3', 'G2', 'G2'], 4, 0.45),
      ...Array.from({ length: 64 }, (_, i) => ({ b: i * 0.5, n: 0, d: 0.1, v: 'hat' as Voice, vel: i % 2 ? 0.18 : 0.32 })),
    ],
  },
  {
    id: 'merry-christmas',
    label: 'We Wish You a Merry Christmas',
    mood: 'festive',
    bpm: 150,
    loopBeats: 30,
    source: 'Traditional English carol — public domain. Arrangement © YippeeWish.',
    build: () =>
      melody(
        'D4:1 G4:1 G4:.5 A4:.5 G4:.5 F#4:.5 E4:1 E4:1 E4:1 A4:1 A4:.5 B4:.5 A4:.5 G4:.5 F#4:1 D4:1 D4:1 B4:1 B4:.5 C5:.5 B4:.5 A4:.5 G4:1 E4:1 D4:.5 D4:.5 E4:1 A4:1 F#4:1 G4:3',
        'box', 0, 12,
      ),
  },
  {
    id: 'auld-lang-syne',
    label: 'Auld Lang Syne (new year)',
    mood: 'tender',
    bpm: 84,
    loopBeats: 32,
    source: 'Traditional Scottish melody — public domain. Arrangement © YippeeWish.',
    build: () => [
      ...melody(
        'C4:1 F4:1.5 F4:.5 F4:1 A4:1 G4:1.5 F4:.5 G4:1 A4:.5 G4:.5 F4:1.5 F4:.5 A4:1 C5:1 D5:3 D5:1 C5:1.5 A4:.5 A4:1 F4:1 G4:1.5 F4:.5 G4:1 A4:.5 G4:.5 F4:1.5 D4:.5 D4:1 C4:1 F4:3',
        'piano', 0, 12,
      ),
      ...arp([['F3', 'A3', 'C4'], ['C3', 'E3', 'G3'], ['F3', 'A3', 'C4'], ['Bb2', 'D3', 'F3'], ['F3', 'A3', 'C4'], ['C3', 'E3', 'G3'], ['D3', 'F3', 'A3'], ['F3', 'A3', 'C4']], 4, 'pad', [0], 4, 0.18),
    ],
  },
  {
    id: 'ode-to-joy',
    label: 'Ode to Joy (celebration)',
    mood: 'happy',
    bpm: 112,
    loopBeats: 32,
    source: 'Ludwig van Beethoven, Symphony No. 9 (1824) — public domain. Arrangement © YippeeWish.',
    build: () => [
      ...melody(
        'E4:1 E4:1 F4:1 G4:1 G4:1 F4:1 E4:1 D4:1 C4:1 C4:1 D4:1 E4:1 E4:1.5 D4:.5 D4:2 E4:1 E4:1 F4:1 G4:1 G4:1 F4:1 E4:1 D4:1 C4:1 C4:1 D4:1 E4:1 D4:1.5 C4:.5 C4:2',
        'bell', 0, 12,
      ),
      ...arp([['C4', 'E4', 'G4'], ['G3', 'B3', 'D4'], ['C4', 'E4', 'G4'], ['G3', 'B3', 'D4'], ['C4', 'E4', 'G4'], ['G3', 'B3', 'D4'], ['C4', 'E4', 'G4'], ['G3', 'B3', 'C4']], 4, 'pluck', [0, 2, 1, 2], 0.5, 0.2),
    ],
  },
  {
    id: 'twinkle',
    label: 'Twinkle Twinkle (lullaby)',
    mood: 'calm',
    bpm: 92,
    loopBeats: 48,
    source: 'Traditional French melody "Ah ! vous dirai-je, maman" — public domain. Arrangement © YippeeWish.',
    build: () =>
      melody(
        'C4:1 C4:1 G4:1 G4:1 A4:1 A4:1 G4:2 F4:1 F4:1 E4:1 E4:1 D4:1 D4:1 C4:2 G4:1 G4:1 F4:1 F4:1 E4:1 E4:1 D4:2 G4:1 G4:1 F4:1 F4:1 E4:1 E4:1 D4:2 C4:1 C4:1 G4:1 G4:1 A4:1 A4:1 G4:2 F4:1 F4:1 E4:1 E4:1 D4:1 D4:1 C4:2',
        'box', 0, 24, 0.7,
      ),
  },
  {
    id: 'canon',
    label: 'Canon in D (wedding)',
    mood: 'romantic',
    bpm: 66,
    loopBeats: 16,
    source: 'Johann Pachelbel, c. 1680 — public domain. Arrangement © YippeeWish.',
    build: () => [
      ...arp([['D3', 'F#3', 'A3'], ['A2', 'C#3', 'E3'], ['B2', 'D3', 'F#3'], ['F#2', 'A2', 'C#3'], ['G2', 'B2', 'D3'], ['D3', 'F#3', 'A3'], ['G2', 'B2', 'D3'], ['A2', 'C#3', 'E3']], 2, 'piano', [0, 1, 2, 3, 2, 1, 0, 1], 0.25, 0.4),
      ...melody('F#5:2 E5:2 D5:2 C#5:2 B4:2 A4:2 B4:2 C#5:2', 'bell', 0, 0, 0.55),
    ],
  },
  {
    id: 'sunny-day',
    label: 'Sunny Day (ukulele pop)',
    mood: 'happy',
    bpm: 112,
    loopBeats: 16,
    source: 'Original composition © YippeeWish, free to use in cards made with YippeeWish.',
    build: () => [
      ...arp(C_POP, 4, 'pluck', [0, 1, 2, 1, 3, 1, 2, 1], 0.5, 0.5),
      ...bassLine(['C3', 'G2', 'A2', 'F2'], 4, 0.4),
      ...melody('E5:1.5 D5:.5 C5:1 G4:1 D5:1.5 C5:.5 B4:2 C5:1 E5:1 A5:1 G5:1 F5:1.5 E5:.5 C5:2', 'box', 0, 0, 0.55),
    ],
  },
  {
    id: 'party-time',
    label: 'Party Time (dance)',
    mood: 'party',
    bpm: 124,
    loopBeats: 16,
    source: 'Original composition © YippeeWish, free to use in cards made with YippeeWish.',
    build: () => [
      ...drums(4),
      ...bassLine(['A2', 'F2', 'C3', 'G2'], 4, 0.55),
      ...arp([['A3', 'C4', 'E4'], ['F3', 'A3', 'C4'], ['C4', 'E4', 'G4'], ['G3', 'B3', 'D4']], 4, 'pluck', [0, 2, 1, 2, 3, 2, 1, 2], 0.5, 0.4),
      ...melody('E5:.5 E5:.5 R:.5 C5:.5 D5:1 E5:1 C5:.5 C5:.5 R:.5 A4:.5 C5:2 G5:.5 G5:.5 R:.5 E5:.5 F5:1 G5:1 D5:.5 D5:.5 R:.5 B4:.5 D5:2', 'box', 0, 0, 0.5),
    ],
  },
  {
    id: 'tender-heart',
    label: 'Tender Heart (piano)',
    mood: 'romantic',
    bpm: 72,
    loopBeats: 16,
    source: 'Original composition © YippeeWish, free to use in cards made with YippeeWish.',
    build: () => [
      ...arp([['F3', 'A3', 'C4', 'E4'], ['D3', 'F3', 'A3', 'C4'], ['Bb2', 'D3', 'F3', 'A3'], ['C3', 'E3', 'G3', 'Bb3']], 4, 'piano', [0, 1, 2, 3, 2, 1], 0.5, 0.38),
      ...melody('A4:2 G4:1 F4:1 F4:2 E4:1 D4:1 D4:3 F4:1 E4:2 G4:2', 'bell', 0, 12, 0.4),
    ],
  },
  {
    id: 'quiet-light',
    label: 'Quiet Light (calm)',
    mood: 'calm',
    bpm: 60,
    loopBeats: 16,
    source: 'Original composition © YippeeWish, free to use in cards made with YippeeWish.',
    build: () => [
      ...arp([['C3', 'G3', 'E4'], ['A2', 'E3', 'C4'], ['F2', 'C3', 'A3'], ['G2', 'D3', 'B3']], 4, 'pad', [0], 4, 0.22),
      ...arp([['C4', 'G4', 'E5'], ['A3', 'E4', 'C5'], ['F3', 'C4', 'A4'], ['G3', 'D4', 'B4']], 4, 'piano', [0, 1, 2, 1], 1, 0.22),
    ],
  },
  {
    id: 'festival-lights',
    label: 'Festival Lights (bells)',
    mood: 'festive',
    bpm: 108,
    loopBeats: 16,
    source: 'Original composition © YippeeWish, free to use in cards made with YippeeWish.',
    build: () => [
      ...arp([['D4', 'F#4', 'A4'], ['B3', 'D4', 'F#4'], ['G3', 'B3', 'D4'], ['A3', 'C#4', 'E4']], 4, 'bell', [0, 1, 2, 3, 2, 1, 0, 2], 0.5, 0.35),
      ...bassLine(['D3', 'B2', 'G2', 'A2'], 4, 0.35),
      ...Array.from({ length: 32 }, (_, i) => ({ b: i * 0.5, n: 0, d: 0.1, v: 'hat' as Voice, vel: 0.2 })),
    ],
  },
  {
    id: 'silly-hop',
    label: 'Silly Hop (kids)',
    mood: 'playful',
    bpm: 128,
    loopBeats: 16,
    source: 'Original composition © YippeeWish, free to use in cards made with YippeeWish.',
    build: () => [
      ...drums(4, 'pop'),
      ...melody('C5:.5 E5:.5 G5:.5 E5:.5 C5:.5 E5:.5 G5:1 A5:.5 G5:.5 F5:.5 E5:.5 D5:2 B4:.5 D5:.5 F5:.5 D5:.5 B4:.5 D5:.5 F5:1 G5:.5 F5:.5 E5:.5 D5:.5 C5:2', 'pluck', 0, 0, 0.55),
      ...bassLine(['C3', 'F2', 'G2', 'C3'], 4, 0.45),
    ],
  },
  ...STUDIO_TRACKS,
  ...SECOND_STUDIO_TRACKS,
];

// Individual CC0 recordings, bundled so recipient links and exports do not
// depend on a third-party stream. Attribution and source hashes: docs/LICENSES.md.
TRACKS.push(
  { id: 'sax-and-piano', label: 'Sax & Piano', mood: 'romantic', bpm: 60, loopBeats: 28,
    asset: '/audio/sax-and-piano.mp3', build: () => [], source: 'Maarten Schellekens · CC0 1.0' },
  { id: 'swingshot', label: 'Swingshot', mood: 'playful', bpm: 60, loopBeats: 40,
    asset: '/audio/swingshot.mp3', build: () => [], source: 'Haley Halcyon · CC0 1.0' },
  ...CURATED_RECORDING_TRACKS,
);

export function trackById(id: string | undefined): Track | undefined {
  return TRACKS.find((t) => t.id === id);
}

const freq = (n: number) => 440 * Math.pow(2, (n - 69) / 12);
const waveCache = new WeakMap<BaseAudioContext, Map<Voice, PeriodicWave>>();
function bodyWave(ctx: BaseAudioContext, v: Voice, partials: number[]) {
  let waves = waveCache.get(ctx);
  if (!waves) { waves = new Map(); waveCache.set(ctx, waves); }
  let wave = waves.get(v);
  if (!wave) {
    const imag = Float32Array.from([0, ...partials]);
    wave = ctx.createPeriodicWave(new Float32Array(imag.length), imag, { disableNormalization: true });
    waves.set(v, wave);
  }
  return wave;
}

function playNote(ctx: BaseAudioContext, out: AudioNode, note: Note, when: number, spb: number, noise: AudioBuffer) {
  const vel = (note.vel ?? 0.8) * 0.5;
  const dur = note.d * spb;
  const g = ctx.createGain();
  // Spread notes a little across the stereo field so the mix sounds wider and less boxy.
  if (typeof (ctx as any).createStereoPanner === 'function' && !['kick', 'soft-kick', 'bass', 'upright'].includes(note.v)) {
    const pan = ctx.createStereoPanner();
    pan.pan.value = Math.max(-0.45, Math.min(0.45, ((note.n % 12) - 5.5) / 14 + (note.v === 'hat' ? 0.25 : 0)));
    g.connect(pan).connect(out);
  } else g.connect(out);
  const env = (attack: number, decay: number, peak = vel) => {
    g.gain.setValueAtTime(0.0001, when);
    g.gain.exponentialRampToValueAtTime(peak, when + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, when + attack + decay);
  };
  const osc = (type: OscillatorType, f: number, detune = 0, gain = 1, stopAt = when + dur + 2, soften = false) => {
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.value = f;
    o.detune.value = detune;
    const og = ctx.createGain();
    og.gain.value = gain;
    if (soften) {
      og.gain.setValueAtTime(gain, when);
      og.gain.exponentialRampToValueAtTime(.0001, stopAt);
    }
    o.connect(og).connect(g);
    o.start(when);
    o.stop(stopAt);
    return o;
  };
  const body = (partials: number[], f: number, stopAt: number) => {
    const o = ctx.createOscillator();
    o.setPeriodicWave(bodyWave(ctx, note.v, partials));
    o.frequency.value = f;
    o.connect(g);
    o.start(when);
    o.stop(stopAt);
  };
  const noiseSrc = (filterType: BiquadFilterType, f: number) => {
    const s = ctx.createBufferSource();
    s.buffer = noise;
    const bq = ctx.createBiquadFilter();
    bq.type = filterType;
    bq.frequency.value = f;
    s.connect(bq).connect(g);
    s.start(when);
    s.stop(when + 0.4);
  };
  const f = freq(note.n);
  switch (note.v) {
    case 'box':
      env(0.005, 1.6);
      osc('sine', f);
      osc('sine', f * 4, 0, 0.18);
      osc('triangle', f * 2, 3, 0.12);
      break;
    case 'bell':
      env(0.004, 1.9, vel * 0.9);
      osc('sine', f);
      osc('sine', f * 2.76, 0, 0.25);
      osc('sine', f * 5.4, 0, 0.08);
      break;
    case 'pluck': {
      env(0.004, 0.45);
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(Math.min(8000, f * 8), when);
      lp.frequency.exponentialRampToValueAtTime(Math.max(200, f * 1.5), when + 0.3);
      g.disconnect();
      g.connect(lp).connect(out);
      osc('triangle', f);
      osc('sawtooth', f, 5, 0.25);
      break;
    }
    case 'piano':
      env(0.008, Math.max(0.8, dur * 1.6), vel * 0.85);
      osc('triangle', f);
      osc('sine', f * 2, 0, 0.3);
      osc('sine', f * 3, 0, 0.08);
      break;
    case 'pad': {
      g.gain.setValueAtTime(0.0001, when);
      g.gain.linearRampToValueAtTime(vel * 0.5, when + Math.min(1, dur / 2));
      g.gain.linearRampToValueAtTime(0.0001, when + dur + 0.6);
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 1400;
      g.disconnect();
      g.connect(lp).connect(out);
      osc('sawtooth', f, -7, 0.3, when + dur + 0.7);
      osc('sawtooth', f, 7, 0.3, when + dur + 0.7);
      osc('sine', f / 2, 0, 0.4, when + dur + 0.7);
      break;
    }
    case 'bass':
      env(0.01, Math.max(0.25, dur * 0.9), vel * 0.9);
      osc('sine', f);
      osc('triangle', f, 0, 0.3);
      break;
    case 'kick': {
      env(0.002, 0.35, vel * 1.4);
      const o = osc('sine', 150);
      o.frequency.setValueAtTime(150, when);
      o.frequency.exponentialRampToValueAtTime(45, when + 0.25);
      break;
    }
    case 'clap':
      env(0.002, 0.18, vel * 0.8);
      noiseSrc('bandpass', 1500);
      break;
    case 'hat':
      env(0.001, 0.05, vel * 0.5);
      noiseSrc('highpass', 7000);
      break;
    case 'felt': {
      const end = when + dur + .75;
      const body = Math.max(.18, dur);
      g.gain.setValueAtTime(.0001, when);
      g.gain.exponentialRampToValueAtTime(vel * .64, when + .012);
      g.gain.exponentialRampToValueAtTime(vel * .24, when + .17);
      g.gain.exponentialRampToValueAtTime(vel * .09, when + .18 + body * .72);
      g.gain.exponentialRampToValueAtTime(.0001, end);
      osc('sine', f, -1.8, .72, end + .03);
      osc('triangle', f, 2.6, .24, end + .03);
      osc('sine', f * 2.003, .9, .16, end + .03);
      osc('sine', f * 3.013, 0, .07 + vel * .14, when + .11, true);
      break;
    }
    case 'nylon': {
      const end = when + dur + .17;
      env(.006, dur + .14, vel * .63);
      body([.67, .27, .055, 0, .022], f, end);
      osc('sine', f * 3.004, 0, .13, when + .08, true);
      break;
    }
    case 'rhodes': {
      // Decaying tone-bar overtone above a sustained, lightly detuned fundamental.
      const end = when + dur + .65;
      env(.011, dur + .57, vel * .65);
      body([.97, .124, .038], f, end);
      osc('sine', f * 6.95, 0, .13 + vel * .13, when + .105, true);
      break;
    }
    case 'upright': {
      const end = when + dur + .26;
      env(.009, dur + .19, vel * .84);
      body([.98, .12, .022], f, end);
      osc('triangle', 4 * f, 0, .075, when + .09, true);
      break;
    }
    case 'chank': {
      const end = when + dur + .095;
      env(.003, dur + .06, vel * .59);
      body([.55, .073, .16, 0, .085, 0, .026], f, end);
      break;
    }
    case 'bowed': {
      const rise = Math.min(.96, dur * .35);
      const release = when + dur + .71;
      g.gain.setValueAtTime(.0001, when);
      g.gain.exponentialRampToValueAtTime(vel * .38, when + rise);
      g.gain.linearRampToValueAtTime(vel * .29, when + dur * .85);
      g.gain.exponentialRampToValueAtTime(.0001, release);
      const partial = osc('triangle', f, -5, .4, release + .02);
      osc('triangle', f, 5, .46, release + .02);
      osc('sine', 2 * f, 0, .12, release + .02);
      osc('sine', 3 * f, -2, .07, release + .02);
      const lfo = ctx.createOscillator(), vibrato = ctx.createGain();
      lfo.frequency.value = 4.35;
      vibrato.gain.value = 3.2;
      lfo.connect(vibrato).connect(partial.detune);
      lfo.start(when); lfo.stop(release + .02);
      break;
    }
    case 'glass': {
      const end = when + dur + 1.08;
      env(.024, dur + 1.01, vel * .75);
      osc('sine', f, 0, .76, end);
      osc('sine', 2.01 * f, 0, .22, end);
      osc('sine', 2.72 * f, 0, .19, when + .88, true);
      osc('sine', 5.19 * f, 0, .065, when + .27, true);
      break;
    }
    case 'pizz': {
      const end = when + dur + .25;
      env(.005, dur + .20, vel * .63);
      osc('triangle', f, -2, .58, end);
      osc('sine', f, 2, .27, end);
      osc('sine', 2 * f, 0, .22, when + .18, true);
      osc('sine', 3 * f, 0, .12, when + .085, true);
      break;
    }
    case 'reed': {
      const end = when + dur + .16;
      g.gain.setValueAtTime(.0001, when);
      g.gain.exponentialRampToValueAtTime(vel * .53, when + Math.min(.084, dur * .4));
      g.gain.exponentialRampToValueAtTime(vel * .34, when + dur);
      g.gain.exponentialRampToValueAtTime(.0001, end);
      osc('sine', f, 0, .80, end + .02);
      osc('triangle', f, 3, .30, end + .02);
      osc('sine', 3 * f, 0, .19, end + .02);
      osc('sine', 5 * f, 0, .07, end + .02);
      break;
    }
    case 'brush':
      env(.02, Math.max(.07, dur), vel * .57);
      noiseSrc('bandpass', 5200 + 2500 * vel);
      break;
    case 'brush-snare':
      env(.004, .12, vel * .77);
      noiseSrc('highpass', 1750);
      osc('triangle', 176, 0, .15, when + .08, true);
      break;
    case 'rim':
      env(.0015, .066, vel * .62);
      noiseSrc('bandpass', 2800);
      osc('sine', 883, 0, .29, when + .05, true);
      osc('sine', 1291, 0, .17, when + .028, true);
      break;
    case 'soft-kick': {
      env(.006, .22, vel * 1.03);
      const body = osc('sine', 118, 0, 1, when + .27, true);
      body.frequency.setValueAtTime(118, when);
      body.frequency.exponentialRampToValueAtTime(47, when + .14);
      break;
    }
  }
}

const studioMasterIds: ReadonlySet<string> = new Set(STUDIO_TRACKS.map((t) => t.id));
const studioMaster = (id: string) => studioMasterIds.has(id) ? `/audio/${id}.mp3` : null;

/**
 * Render `seconds` of a track (looped) to an AudioBuffer. Fades out at the
 * end so video loops and exports never click. Browser only.
 */
export async function renderTrack(id: string, seconds: number, sampleRate = 44100): Promise<AudioBuffer | null> {
  const track = trackById(id);
  if (!track || typeof OfflineAudioContext === 'undefined') return null;
  if (track.asset) return renderRecorded(track.asset, sampleRate, seconds);
  const master = studioMaster(id);
  const prepared = master && await renderRecorded(master, sampleRate, seconds);
  return prepared || render(track, seconds, sampleRate, true);
}

/**
 * Render a whole number of loops for live playback with `loop = true`. The
 * reverb tail of the last bars is folded back onto the start, so the loop
 * point is seamless: no fade, no gap, no click.
 */
export async function renderLoop(id: string, minSeconds = 16, sampleRate = 44100): Promise<AudioBuffer | null> {
  const track = trackById(id);
  if (!track || typeof OfflineAudioContext === 'undefined') return null;
  if (track.asset) return renderRecorded(track.asset, sampleRate);
  const master = studioMaster(id);
  const prepared = master && await renderRecorded(master, sampleRate);
  if (prepared) return prepared;
  const loopSec = track.loopBeats * (60 / track.bpm);
  const len = loopSec * Math.max(1, Math.ceil(minSeconds / loopSec));
  const tail = 2.5;
  const full = await render(track, len + tail, sampleRate, false, len);
  const n = Math.round(len * sampleRate);
  const out = new AudioBuffer({ length: n, numberOfChannels: 2, sampleRate });
  for (let c = 0; c < 2; c++) {
    const src = full.getChannelData(c), dst = out.getChannelData(c);
    dst.set(src.subarray(0, n));
    for (let i = n; i < src.length && i - n < n; i++) dst[i - n] += src[i];
  }
  return out;
}

async function render(track: Track, seconds: number, sampleRate: number, fadeOut: boolean, notesUntil = seconds): Promise<AudioBuffer> {
  const ctx = new OfflineAudioContext(2, Math.ceil(seconds * sampleRate), sampleRate);
  const master = ctx.createGain();
  master.gain.setValueAtTime(0.8, 0);
  if (fadeOut) {
    master.gain.setValueAtTime(0.8, Math.max(0, seconds - 0.8));
    master.gain.linearRampToValueAtTime(0, seconds);
  }
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -18;
  comp.ratio.value = 3;
  // Warmer top end: synth partials get harsh above ~7 kHz.
  const warm = ctx.createBiquadFilter();
  warm.type = 'highshelf';
  warm.frequency.value = 6500;
  warm.gain.value = -5;
  const body = ctx.createBiquadFilter();
  body.type = 'lowshelf';
  body.frequency.value = 220;
  body.gain.value = 2;
  // Hall reverb from a synthetic stereo impulse with a short pre-delay.
  const conv = ctx.createConvolver();
  // A compact room keeps the new groove tracks crisp and lowers convolution
  // cost on phones. Preserve the original hall on every legacy track.
  const room = track.id === 'blue-hour' || track.id === 'first-light' ? 1.65
    : track.id === 'ribbon-parade' ? .85
      : STUDIO_TRACKS.includes(track) ? .48 : 2.4;
  const irLen = Math.floor(sampleRate * room);
  const ir = ctx.createBuffer(2, irLen, sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = ir.getChannelData(c);
    for (let i = 0; i < irLen; i++) {
      const t = i / irLen;
      d[i] = (Math.random() * 2 - 1) * Math.pow(1 - t, 3.2) * (i < sampleRate * 0.012 ? i / (sampleRate * 0.012) : 1);
    }
  }
  conv.buffer = ir;
  const pre = ctx.createDelay(0.1);
  pre.delayTime.value = 0.022;
  const damp = ctx.createBiquadFilter();
  damp.type = 'lowpass';
  damp.frequency.value = 5200;
  const wet = ctx.createGain();
  wet.gain.value = 0.3;
  const dry = ctx.createGain();
  dry.gain.value = 0.85;
  const bus = ctx.createGain();
  bus.connect(dry).connect(body);
  bus.connect(pre).connect(conv).connect(damp).connect(wet).connect(body);
  body.connect(warm).connect(comp).connect(master).connect(ctx.destination);

  const noise = ctx.createBuffer(1, sampleRate, sampleRate);
  const nd = noise.getChannelData(0);
  for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;

  const spb = 60 / track.bpm;
  const notes = track.build();
  const loopSec = track.loopBeats * spb;
  for (let offset = 0; offset < notesUntil; offset += loopSec) {
    for (const n of notes) {
      const when = offset + n.b * spb;
      if (when < notesUntil - 0.05) playNote(ctx, bus, n, when, spb, noise);
    }
  }
  return ctx.startRendering();
}
