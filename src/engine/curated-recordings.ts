import type { Track } from './music';
import data from '../../public/audio/cc0-recordings.json';

type Recording = {
  id: string; title: string; artist: string; description: string;
  mood: Track['mood']; asset: string; durationSeconds: number;
};

export const CURATED_RECORDINGS: readonly Recording[] = data as Recording[];
export const CC0_RECORDING_IDS: ReadonlySet<string> = new Set([
  'sax-and-piano', 'swingshot', ...CURATED_RECORDINGS.map((t) => t.id),
]);

export const CURATED_RECORDING_TRACKS: Track[] = CURATED_RECORDINGS.map((t) => ({
  id: t.id, label: t.title, mood: t.mood, bpm: 60, loopBeats: t.durationSeconds,
  asset: t.asset, build: () => [], source: t.artist + ' · CC0 1.0',
}));
