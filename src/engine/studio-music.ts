import type { Note, Track, Voice } from './music';

const source = 'Original composition and arrangement by YippeeWish, free to use in cards made with YippeeWish.';
const pitches: Record<string, number> = { C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4, F: 5, 'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11 };
function note(v: Voice, b: number, pitch: string, d: number, vel: number): Note {
  return { v, b, n: (Number(pitch.slice(-1)) + 1) * 12 + pitches[pitch.slice(0, -1)], d, vel };
}
const hit = (v: Voice, b: number, vel: number, d = .14) => note(v, b, 'C3', d, vel);
type Cue = [beat: number, pitch: string, length: number, velocity: number];
const phrase = (v: Voice, at: number, cues: Cue[]) => cues.map(([b, p, d, vel]) => note(v, at + b, p, d, vel));
const voicing = (v: Voice, b: number, notes: string[], d: number, vel: number, spread = .018) =>
  notes.map((p, i) => note(v, b + i * spread, p, d, vel * (1 - i * .065)));

function firstLight(): Note[] {
  // D major, suspended common tones. The bass is spaced wide rather than blocked chords.
  const bass = [['D2','A2','F#3'], ['B2','F#3','A3'], ['G2','D3','F#3'], ['A2','E3','G3'],
                ['F#2','C#3','A3'], ['G2','D3','B3'], ['E2','B2','G3'], ['A2','E3','G3']];
  const air = [['A3','E4'], ['A3','D4'], ['A3','B3'], ['A3','B3'], ['A3','E4'], ['A3','D4'], ['B3','D4'], ['B3','C#4']];
  return [
    ...bass.flatMap(([root, fifth, inner], i) => phrase('felt', i * 4, [[0,root,2.65,.47],[.74,fifth,2.3,.25],[1.5,inner,2.15,.2],[3.03,fifth,.73,.16]])),
    ...air.flatMap((notes, i) => voicing('felt', i * 4 + .28, notes, 2.55, .21, .07)),
    ...phrase('felt', 0, [[.47,'F#4',1.18,.57],[1.9,'A4',.6,.42],[2.57,'E5',1.62,.55],[4.77,'D5',1.08,.43],
      [6.13,'B4',1.05,.35],[8.11,'A4',1.58,.46],[10.02,'B4',.65,.36],[10.78,'F#5',1.13,.58],[12.15,'E5',1.58,.45],
      [14.15,'C#5',1.38,.32],[16.55,'F#4',.85,.4],[17.68,'A4',.64,.36],[18.46,'E5',1.6,.59],[20.7,'D5',1.38,.52],
      [22.51,'B4',.94,.37],[24.38,'G4',.66,.42],[25.29,'B4',.73,.4],[26.09,'A4',1.55,.51],[28.48,'E5',1.15,.4],
      [30.09,'C#5',1.3,.25]]),
  ];
}

function terraceBossa(): Note[] {
  const chords = [
    ['D3','F3','C4','E4'], ['G2','F3','B3','E4'], ['C3','E3','B3','D4'], ['F2','E3','A3','D4'],
    ['Bb2','F3','A3','D4'], ['E3','G#3','D4','F4'], ['A2','G3','C4','E4'], ['A2','G3','C#4','F4'],
  ];
  const roots = ['D2','G2','C2','F2','Bb1','E2','A1','A1'];
  const fifths = ['A2','D3','G2','C3','F2','B2','E2','E2'];
  const approaches = ['F#2','B1','E2','A1','Eb2','G#1','E2','C#2'];
  return [
    ...chords.flatMap((chord, i) => {
      const b = 4 * i;
      return [
        ...[[.02,.35],[.78,.22],[1.55,.28],[2.53,.31],[3.51,.29]].flatMap(([off, vel], j) =>
          voicing('nylon', b + off, j === 1 ? chord.slice(1) : chord, j === 2 ? .48 : .29, vel, j % 2 ? .009 : .02)),
        ...phrase('upright', b, [[0,roots[i],.8,.54],[1.51,fifths[i],.28,.36],[2,roots[i],.84,.49],[3.53,approaches[i],.22,.35]]),
        ...[.02,.51,1.01,1.54,2.02,2.5,3.03,3.55].map((off, j) => hit('brush', b + off, j % 2 ? .19 : .12, .22)),
        hit('rim', b + (i % 2 ? 2.52 : 1.5), .25), hit('rim', b + 3.49, .22),
        hit('soft-kick', b, .31), hit('soft-kick', b + 2.02, .22),
      ];
    }),
    ...phrase('nylon', 0, [[.53,'A4',.28,.43],[1.04,'C5',.58,.5],[2.02,'E5',.66,.51],[3.19,'D5',.51,.44],
      [4.72,'B4',.23,.4],[5.04,'G4',.79,.4],[6.55,'A4',.53,.47],[7.51,'B4',.27,.39],
      [8.44,'D5',.54,.43],[9.53,'E5',.25,.5],[10.05,'G5',.64,.51],[11.28,'E5',.62,.4],
      [13.5,'C5',.64,.43],[14.44,'A4',.55,.36],[16.75,'F4',.4,.4],[17.24,'A4',.26,.52],[17.75,'D5',.55,.49],
      [19.15,'C5',.53,.35],[20.56,'B4',.51,.41],[21.3,'G#4',.35,.45],[22.09,'F4',.66,.43],
      [24.52,'E4',.23,.36],[25.03,'C5',.57,.46],[26.49,'B4',.24,.41],[27,'A4',.57,.4],
      [28.76,'E5',.34,.49],[29.32,'C#5',.56,.41],[30.57,'G4',.82,.34]]),
  ];
}

function paperLanterns(): Note[] {
  const chords = [
    ['F3','Ab3','Bb3','Eb4'], ['C3','Eb3','G3','Bb3'], ['Ab2','C3','G3','Bb3'], ['G2','F3','Bb3','D4'],
    ['F3','Ab3','C4','Eb4'], ['Db3','F3','Ab3','C4'], ['C3','Eb3','G3','Bb3'], ['G2','F3','B3','Eb4'],
  ];
  const roots = ['F2','C2','Ab1','G1','F2','Db2','C2','G1'];
  const bassFills = ['Eb2','G2','G1','Bb1','C2','F2','Bb1','E2'];
  return [
    ...chords.flatMap((notes, i) => {
      const b = 4 * i;
      return [
        ...voicing('rhodes', b + .11, notes, 1.28, i % 2 ? .34 : .4, .029),
        ...voicing('rhodes', b + 1.64, notes.slice(1), .8, .25, .015),
        ...voicing('rhodes', b + 2.66, notes, 1.17, .33, .012),
        ...phrase('upright', b, [[0,roots[i],1.05,.51],[1.66,roots[i],.6,.39],[2.65,bassFills[i],.62,.4],[3.65,roots[(i + 1) % 8],.26,.24]]),
        ...[0, .66, 1, 1.67, 2, 2.65, 3, 3.67].map((off, j) => hit('brush', b + off, [.2,.11,.16,.13,.22,.1,.15,.12][j], .13)),
        ...[0, i % 2 ? 2.66 : 1.66, 2.18].map((off, j) => hit('soft-kick', b + off, [.37,.25,.29][j])),
        hit('brush-snare', b + 1.045, .4), hit('brush-snare', b + 3.025, .46), hit('brush-snare', b + 3.67, i % 4 === 3 ? .24 : .1),
      ];
    }),
    ...phrase('rhodes', 0, [[.67,'Ab4',.54,.38],[1.31,'Eb5',.47,.47],[2.02,'C5',1,.5],[4.65,'G4',.75,.35],
      [5.67,'Bb4',.35,.42],[6.31,'Eb5',.53,.43],[7.12,'D5',.62,.32],[8.66,'C5',1.21,.45],
      [10.67,'G4',.97,.32],[12.65,'Bb4',.57,.39],[14,'D5',1.05,.47],[16.6,'C5',.43,.41],[17.11,'Eb5',.52,.5],
      [18.01,'Ab5',.69,.42],[19.23,'G5',.62,.38],[20.58,'F5',.86,.41],[22.67,'C5',.79,.36],
      [24.68,'Bb4',.56,.39],[25.27,'G4',.83,.39],[26.52,'Eb5',1.04,.45],[28.74,'D5',.6,.33],[30,'B4',1.29,.37]]),
  ];
}

function confettiClub(): Note[] {
  const chords = [['G3','Bb3','D4','F4'],['C4','E4','Bb4','D5'],['F3','A3','Eb4','G4'],['D3','F#3','C4','Eb4']];
  const basses = [['G2','D3','F3','Gb2'],['C2','G2','Bb2','E2'],['F2','C3','Eb3','Db3'],['D2','A2','C3','Gb2']];
  return Array.from({ length: 8 }, (_, i) => {
    const b = i * 4;
    const [r, f, seventh, next] = basses[i % 4];
    return [
      ...phrase('upright', b, [[0,r,.37,.72],[.73,r,.16,.42],[1.52,f,.25,.53],[1.79,seventh,.14,.42],[2,r,.34,.66],
        [2.57,r,.26,.57],[3.23,f,.18,.49],[3.76,next,.18,.37]]),
      ...[.25,.76,1.27,1.76,2.31,2.83,3.31,3.79].flatMap((off, j) =>
        voicing('chank', b + off, j % 3 === 0 ? chords[i % 4].slice(1) : chords[i % 4], j % 3 === 0 ? .095 : .14,
          [.26,.43,.18,.36,.23,.42,.19,.33][j], .007)),
      ...[0,.76,2,2.75].map((off, j) => hit('soft-kick', b + off, [.57,.32,.52,.38][j])),
      ...[1.016,3.013].map((off, j) => hit('brush-snare', b + off, [.52,.59][j])),
      ...Array.from({ length: 8 }, (_, j) => hit(j % 4 === 3 ? 'brush' : 'hat', b + j * .5 + (j % 2 ? .018 : 0), j % 2 ? .25 : .16)),
      ...phrase('rhodes', b, i % 4 === 0 ? [[.52,'D5',.23,.49],[1.03,'F5',.29,.57],[1.78,'G5',.6,.51],[3.07,'Bb4',.41,.42]]
        : i % 4 === 1 ? [[1.53,'E5',.31,.52],[2.07,'D5',.52,.43],[3.4,'Bb4',.32,.36]]
        : i % 4 === 2 ? [[.26,'C5',.27,.51],[.79,'Eb5',.34,.48],[1.54,'G5',.54,.56],[2.6,'Eb5',.54,.39]]
        : [[1.02,'A4',.63,.34],[2.02,'C5',.3,.44],[2.6,'F#5',.75,.5]]),
    ];
  }).flat();
}

function blueHour(): Note[] {
  const harmony = [
    ['B2','F#3','A3','C#4'], ['G2','D3','A3','B3'], ['D3','F#3','A3','E4'], ['A2','E3','B3','D4'],
  ];
  return [
    ...harmony.flatMap((chord, i) => voicing('bowed', i * 8, chord, 7.05, [.28,.25,.28,.25][i], .18)),
    ...phrase('glass', 0, [[.8,'F#5',2.1,.28],[3.48,'C#5',2.8,.31],[7.04,'A4',2,.19],[9.26,'B4',2.4,.29],
      [11.87,'D5',2.75,.27],[15.18,'A4',1.76,.21],[17.15,'E5',2.3,.32],[20.04,'F#5',2.34,.27],
      [23.09,'C#5',1.83,.23],[25.33,'B4',2.3,.29],[28.06,'A4',2.65,.23],[30.9,'E4',1.3,.13]]),
    ...phrase('felt', 0, [[0,'B1',3.7,.29],[6.36,'F#3',2.11,.19],[8.05,'G2',3.75,.24],[14.26,'D3',1.98,.17],
      [16,'D2',4.3,.27],[22.42,'A3',2.16,.19],[24,'A2',4.14,.24],[29.86,'E3',1.85,.18]]),
  ];
}

function ribbonParade(): Note[] {
  const chords = [['G2','D3','B3','D4'],['C3','G3','E4','G4'],['E3','B2','G3','D4'],['A2','E3','G3','C#4'],
                  ['B2','F#3','D4','G4'],['C3','G3','E4','A4'],['A2','E3','C4','G4'],['D3','A3','F#4','C5']];
  const melody: Cue[] = [[0,'D5',.62,.52],[.81,'B4',.45,.43],[1.51,'G4',.4,.44],[2,'A4',.63,.5],[2.79,'B4',.42,.52],[3.3,'D5',.53,.58],
    [4,'E5',.67,.54],[4.84,'D5',.44,.48],[5.35,'B4',.42,.46],[6,'G4',1.38,.48],[8,'B4',.61,.51],[8.82,'D5',.45,.53],
    [9.51,'G5',.84,.61],[10.5,'F#5',.4,.44],[11,'E5',.72,.56],[12,'C#5',.62,.48],[12.83,'E5',.42,.49],[13.5,'A5',1.12,.6],
    [15,'G5',.79,.43],[16,'F#5',.52,.55],[16.72,'D5',.55,.47],[17.5,'B4',.63,.45],[18.32,'D5',.37,.5],[19,'G5',.68,.57],
    [20,'E5',.69,.56],[20.86,'C5',.44,.47],[21.49,'A4',.44,.43],[22,'G4',1.39,.51],[24,'C5',.51,.53],[24.7,'E5',.55,.55],
    [25.5,'G5',.38,.50],[26,'A5',.55,.62],[26.64,'G5',.44,.48],[27.25,'E5',.47,.51],[28,'F#5',.54,.55],[28.82,'D5',.58,.50],
    [29.5,'C5',.45,.49],[30,'A4',1.44,.49]];
  return [
    ...chords.flatMap(([root, fifth, top, voice], i) => {
      const b = i * 4;
      return [
        ...phrase('pizz', b, [[0,root,.48,.55],[.75,fifth,.33,.33],[1.5,top,.25,.39],[2,root,.38,.47],
          [2.78,voice,.25,.41],[3.48,fifth,.32,.32]]),
        ...voicing('bowed', b + .05, [fifth, top, voice], 3.25, .2, .047),
      ];
    }),
    ...phrase('reed', 0, melody),
    ...phrase('glass', 0, [[3.32,'D6',.77,.18],[9.52,'G6',.95,.16],[13.56,'A6',.74,.18],[19.03,'G6',.86,.17],[26.04,'A6',.85,.16]]),
  ];
}

export const STUDIO_TRACKS: Track[] = [
  { id: 'first-light', label: 'First Light · felt piano', mood: 'tender', bpm: 76, loopBeats: 32, source, build: () => firstLight().map((n) => ({ ...n, vel: (n.vel ?? .8) * 1.12 })) },
  { id: 'terrace-bossa', label: 'Terrace Bossa · nylon & brushes', mood: 'happy', bpm: 120, loopBeats: 32, source, build: terraceBossa },
  { id: 'paper-lanterns', label: 'Paper Lanterns · mellow lo-fi', mood: 'calm', bpm: 88, loopBeats: 32, source, build: paperLanterns },
  { id: 'confetti-club', label: 'Confetti Club · pocket funk', mood: 'party', bpm: 112, loopBeats: 32, source, build: confettiClub },
  { id: 'blue-hour', label: 'Blue Hour · ambient nocturne', mood: 'calm', bpm: 66, loopBeats: 32, source, build: () => blueHour().map((n) => ({ ...n, vel: (n.vel ?? .8) * 1.27 })) },
  { id: 'ribbon-parade', label: 'Ribbon Parade · chamber pop', mood: 'festive', bpm: 120, loopBeats: 32, source, build: ribbonParade },
];
