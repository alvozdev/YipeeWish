import type { LayoutId, Template } from './templates';

export const LAYOUT_NAME: Record<LayoutId, string> = {
  hero: 'Big Smile', framed: 'Classic Frame', bold: 'Bold Type', arch: 'Arch Window', polaroid: 'Polaroid',
  blob: 'Bubble Pop', minimal: 'Clean Lines', glow: 'Night Glow', burst: 'Sunburst', ribbon: 'Ribbon Banner',
  pop3d: 'Pop Out', stack: 'Big Stack', trio: 'Trio', window: 'Glass Window', ticket: 'Invitation',
  neon: 'Neon Night', garland: 'Garland', postcard: 'Postcard', spotlight: 'Spotlight', orbit: 'Orbit',
};

export const COLLECTIONS = [
  { id: 'all', label: 'All styles', match: (_: Template) => true },
  { id: 'editorial', label: 'Fine stationery', match: (t: Template) => ['framed', 'arch', 'minimal', 'postcard', 'window', 'spotlight', 'ticket'].includes(t.layout) },
  { id: '3d', label: '3D designs', match: (t: Template) => t.tags.includes('3d') },
  { id: 'playful', label: 'Playful', match: (t: Template) => ['hero', 'blob', 'burst', 'bold', 'ribbon', 'stack', 'garland', 'orbit'].includes(t.layout) },
  { id: 'photo', label: 'Photo cards', match: (t: Template) => t.layout === 'polaroid' },
  { id: 'night', label: 'After dark', match: (t: Template) => ['glow', 'neon'].includes(t.layout) },
  { id: 'premium', label: 'Premium', match: (t: Template) => t.premium != null },
] as const;

export function layoutDetail(t: Template) {
  if (t.premium) return 'Original vector artwork';
  if (t.layout === 'polaroid') return 'Photo card';
  if (t.layout === 'ticket') return 'Invitation';
  if (t.tags.includes('3d')) return '3D card';
  if (COLLECTIONS[1].match(t)) return 'Fine stationery';
  if (COLLECTIONS[5].match(t)) return 'After dark';
  return 'Illustrated card';
}
