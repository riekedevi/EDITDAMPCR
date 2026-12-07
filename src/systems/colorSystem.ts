export interface ColorPalettePreset {
  id: string;
  name: string;
  colors: string[];
}

export const DEFAULT_COLOR_PALETTES: ColorPalettePreset[] = [
  {
    id: 'dampingcare-default',
    name: 'Dampingcare Pink & Blue',
    colors: ['#F8BBD0', '#B3E5FC', '#FFFFFF', '#FCE4EC', '#0F172A', '#DDD6FE'],
  },
  {
    id: 'soft-pastel',
    name: 'Soft Pastel',
    colors: ['#FDE2E4', '#E2ECE9', '#FFF1E6', '#CDDAFD', '#1E293B', '#DFE7FD'],
  },
  {
    id: 'minimalist-neutral',
    name: 'Minimalist Neutral',
    colors: ['#F5F2EB', '#E6DFD3', '#FFFFFF', '#C9BFA9', '#1C1917', '#78716C'],
  },
  {
    id: 'monochrome',
    name: 'Monochrome',
    colors: ['#FFFFFF', '#F1F5F9', '#CBD5E1', '#64748B', '#0F172A', '#000000'],
  },
  {
    id: 'bold-contrast',
    name: 'Bold & Contrast',
    colors: ['#0F172A', '#EC4899', '#0284C7', '#FEF08A', '#FFFFFF', '#7C3AED'],
  },
];

export function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const clean = hex.replace('#', '').trim();
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return null;
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16),
  };
}

export function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((x) => x.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  );
}
