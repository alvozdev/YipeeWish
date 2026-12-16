import type { Fill } from '../engine/types';

export interface Palette {
  id: string;
  bg: Fill;
  /** Headline colour. */
  ink: string;
  /** Secondary text colour. */
  ink2: string;
  accent: string;
  accent2: string;
  /** Panel / shape fill drawn behind stickers or text. */
  panel: string;
  dark: boolean;
}

const lin = (angle: number, ...colors: string[]): Fill => ({
  type: 'linear',
  angle,
  stops: colors.map((c, i) => [i / (colors.length - 1), c] as [number, string]),
});
const rad = (cx: number, cy: number, ...colors: string[]): Fill => ({
  type: 'radial',
  cx,
  cy,
  stops: colors.map((c, i) => [i / (colors.length - 1), c] as [number, string]),
});

export const PALETTES: Palette[] = [
  { id: 'candy', bg: lin(160, '#ffe3f1', '#ffd1e8', '#e9d8ff'), ink: '#d6246e', ink2: '#5b2a86', accent: '#ff5a9a', accent2: '#7b61ff', panel: '#ffffff', dark: false },
  { id: 'sunset', bg: lin(170, '#ffcf71', '#ff8a5b', '#e8456b'), ink: '#ffffff', ink2: '#fff4e6', accent: '#fff1a8', accent2: '#7a1f4d', panel: '#fff6ee', dark: true },
  { id: 'citrus', bg: lin(150, '#fff7c2', '#ffe08a'), ink: '#1f6f4a', ink2: '#3a4a2a', accent: '#ff8a3d', accent2: '#2ec27e', panel: '#ffffff', dark: false },
  { id: 'berry', bg: lin(155, '#3a0d52', '#7a1a6c', '#c2306b'), ink: '#ffe3ef', ink2: '#ffc6dc', accent: '#ffb3d1', accent2: '#ffd36e', panel: '#ffffff22', dark: true },
  { id: 'pastel', bg: lin(165, '#e8f4ff', '#f6e8ff', '#ffeef3'), ink: '#5a4bd1', ink2: '#6b5b7b', accent: '#ff8fb1', accent2: '#7cc6ff', panel: '#ffffff', dark: false },
  { id: 'midnight', bg: rad(0.5, 0.25, '#2b2f6b', '#131536', '#07081a'), ink: '#ffe9a8', ink2: '#cfd3ff', accent: '#ffd36e', accent2: '#8c9bff', panel: '#ffffff14', dark: true },
  { id: 'mint', bg: lin(160, '#e3fff4', '#c4f2e2'), ink: '#0d6b57', ink2: '#2f4f48', accent: '#ff7a8a', accent2: '#2bb39a', panel: '#ffffff', dark: false },
  { id: 'blush', bg: lin(170, '#fff1ee', '#ffd9d6'), ink: '#b8324f', ink2: '#6b3a45', accent: '#ff7d93', accent2: '#e8b4a0', panel: '#ffffff', dark: false },
  { id: 'wine', bg: lin(165, '#5b0f24', '#8e1b3a'), ink: '#ffe0e6', ink2: '#f6c4cf', accent: '#ff8fa8', accent2: '#e7c17a', panel: '#ffffff1a', dark: true },
  { id: 'gold', bg: lin(160, '#fffaf0', '#f5e6c4'), ink: '#8a6414', ink2: '#5a4a2a', accent: '#d4a531', accent2: '#b07d1c', panel: '#ffffff', dark: false },
  { id: 'ivory', bg: { type: 'solid', color: '#fbf7ef' }, ink: '#3c3a36', ink2: '#6b665e', accent: '#c9a46a', accent2: '#8fa58f', panel: '#ffffff', dark: false },
  { id: 'sage', bg: lin(170, '#eef4ea', '#d8e6d0'), ink: '#3d5a3a', ink2: '#4f5f4a', accent: '#e59f71', accent2: '#7c9a6d', panel: '#ffffff', dark: false },
  { id: 'babyblue', bg: lin(165, '#eaf6ff', '#d4ecff'), ink: '#2a6ab3', ink2: '#3c5a7a', accent: '#ffb3c7', accent2: '#7cc6ff', panel: '#ffffff', dark: false },
  { id: 'navy', bg: lin(165, '#0f2747', '#1d3f73'), ink: '#ffffff', ink2: '#cfe0ff', accent: '#ffd36e', accent2: '#5fb0ff', panel: '#ffffff14', dark: true },
  { id: 'ocean', bg: lin(170, '#bff0ff', '#4cc9f0', '#2a6fdb'), ink: '#ffffff', ink2: '#eaf8ff', accent: '#ffe066', accent2: '#0b3d91', panel: '#ffffff2a', dark: true },
  { id: 'dusk', bg: lin(170, '#3b2e5a', '#6b4e8a', '#c07a9a'), ink: '#fff1e6', ink2: '#f0d9ff', accent: '#ffd59e', accent2: '#c6b3ff', panel: '#ffffff1a', dark: true },
  { id: 'terracotta', bg: lin(165, '#fbe7da', '#f2c6a8'), ink: '#8a3b1d', ink2: '#5a3a2a', accent: '#d9653b', accent2: '#6b8a4f', panel: '#ffffff', dark: false },
  { id: 'evergreen', bg: lin(165, '#0d3b2e', '#14573f'), ink: '#fff4d6', ink2: '#d8f0e0', accent: '#e8483f', accent2: '#ffd36e', panel: '#ffffff14', dark: true },
  { id: 'cranberry', bg: lin(165, '#8c1022', '#c21f32'), ink: '#ffffff', ink2: '#ffe3e3', accent: '#ffd36e', accent2: '#2e8b57', panel: '#ffffff1a', dark: true },
  { id: 'snow', bg: lin(170, '#f4f9ff', '#dfeefc'), ink: '#b3202e', ink2: '#29506b', accent: '#2e8b57', accent2: '#e8483f', panel: '#ffffff', dark: false },
  { id: 'marigold', bg: lin(160, '#fff0c2', '#ffc94a', '#ff9a1f'), ink: '#7a1f00', ink2: '#5a2a00', accent: '#d6246e', accent2: '#ffffff', panel: '#fff8e1', dark: false },
  { id: 'saffron', bg: lin(165, '#ff9933', '#e8590c', '#a61e4d'), ink: '#fff7d6', ink2: '#ffe8cc', accent: '#ffd43b', accent2: '#ffffff', panel: '#ffffff22', dark: true },
  { id: 'emerald', bg: rad(0.5, 0.2, '#1f7a5a', '#0b4a3a', '#062b24'), ink: '#ffe6a3', ink2: '#d9f2e6', accent: '#f2c14e', accent2: '#ffffff', panel: '#ffffff14', dark: true },
  { id: 'lucky', bg: lin(165, '#c8102e', '#9e0b22'), ink: '#ffd54a', ink2: '#ffe9b0', accent: '#ffd54a', accent2: '#ffffff', panel: '#ffffff1a', dark: true },
  { id: 'spooky', bg: rad(0.5, 0.3, '#3a2a5a', '#1a1030', '#0a0614'), ink: '#ff9a3c', ink2: '#d6c6ff', accent: '#ff7a1a', accent2: '#9bff7a', panel: '#ffffff14', dark: true },
  { id: 'dawn', bg: lin(175, '#fff3d6', '#ffd6b8', '#f7b7c4'), ink: '#8a3b2a', ink2: '#6b4a3e', accent: '#ff9a5a', accent2: '#f4c04e', panel: '#ffffff', dark: false },
  { id: 'clover', bg: lin(160, '#e6f7e1', '#b9e6a8'), ink: '#14632f', ink2: '#2f5a33', accent: '#f2b632', accent2: '#2e9a4a', panel: '#ffffff', dark: false },
];

export const PALETTE_BY_ID = new Map(PALETTES.map((p) => [p.id, p]));
