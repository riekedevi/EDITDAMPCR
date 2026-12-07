export type TypographyMood =
  | 'General / Aesthetic'
  | 'Storytelling'
  | 'Educational'
  | 'POV'
  | 'UGC'
  | 'Cinematic B-Roll'
  | 'Important Words / Highlight';

export interface FontOption {
  label: string;
  requestedName: string;
  cssFamily: string;
  actualLoadedFont: string;
  fallbackNotice?: string;
  moods: TypographyMood[];
}

export const STUDIO_FONT_LIBRARY: FontOption[] = [
  {
    label: 'Didot / Playfair Display',
    requestedName: 'Didot',
    cssFamily: "'Playfair Display', 'Didot', Georgia, serif",
    actualLoadedFont: 'Playfair Display',
    fallbackNotice: 'Playfair Display dimuat sebagai padanan editorial Didot lintas OS.',
    moods: ['General / Aesthetic', 'Cinematic B-Roll'],
  },
  {
    label: 'Bodoni 72 / Cormorant Garamond',
    requestedName: 'Bodoni 72',
    cssFamily: "'Cormorant Garamond', 'Bodoni MT', serif",
    actualLoadedFont: 'Cormorant Garamond',
    fallbackNotice: 'Cormorant Garamond dimuat sebagai padanan legal berlisensi terbuka untuk Bodoni 72.',
    moods: ['General / Aesthetic', 'Cinematic B-Roll'],
  },
  {
    label: 'Baskerville / Libre Baskerville',
    requestedName: 'Baskerville',
    cssFamily: "'Libre Baskerville', Baskerville, Georgia, serif",
    actualLoadedFont: 'Libre Baskerville',
    moods: ['Storytelling'],
  },
  {
    label: 'Georgia / Warm Narrative',
    requestedName: 'Georgia',
    cssFamily: "Georgia, 'Libre Baskerville', serif",
    actualLoadedFont: 'Georgia',
    moods: ['Storytelling'],
  },
  {
    label: 'SF Pro / Plus Jakarta Sans',
    requestedName: 'SF Pro',
    cssFamily: "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif",
    actualLoadedFont: 'Plus Jakarta Sans',
    fallbackNotice: 'Plus Jakarta Sans dimuat agar ketajaman export konsisten di semua perangkat.',
    moods: ['Educational', 'General / Aesthetic'],
  },
  {
    label: 'Avenir Next / DM Sans',
    requestedName: 'Avenir Next',
    cssFamily: "'DM Sans', 'Avenir Next', sans-serif",
    actualLoadedFont: 'DM Sans',
    fallbackNotice: 'DM Sans dimuat sebagai padanan geometris humanis Avenir Next.',
    moods: ['Educational', 'POV', 'General / Aesthetic'],
  },
  {
    label: 'Futura / Montserrat',
    requestedName: 'Futura',
    cssFamily: "'Montserrat', Futura, sans-serif",
    actualLoadedFont: 'Montserrat',
    fallbackNotice: 'Montserrat dimuat sebagai padanan geometris Futura.',
    moods: ['POV', 'Cinematic B-Roll', 'Important Words / Highlight'],
  },
  {
    label: 'American Typewriter / Space Mono',
    requestedName: 'American Typewriter',
    cssFamily: "'Space Mono', 'Roboto Slab', monospace",
    actualLoadedFont: 'Space Mono',
    moods: ['POV'],
  },
  {
    label: 'SF Rounded / Quicksand',
    requestedName: 'SF Rounded',
    cssFamily: "'Quicksand', sans-serif",
    actualLoadedFont: 'Quicksand',
    fallbackNotice: 'Quicksand dimuat untuk tampilan rounded ramah ala SF Rounded.',
    moods: ['UGC'],
  },
  {
    label: 'Rockwell / Roboto Slab',
    requestedName: 'Rockwell',
    cssFamily: "'Roboto Slab', Rockwell, serif",
    actualLoadedFont: 'Roboto Slab',
    moods: ['Cinematic B-Roll'],
  },
  {
    label: 'Impact / Oswald Condensed',
    requestedName: 'Impact',
    cssFamily: "'Oswald', Impact, sans-serif",
    actualLoadedFont: 'Oswald',
    fallbackNotice: 'Oswald dimuat sebagai display condensed tajam setara Impact / Helvetica Condensed.',
    moods: ['Important Words / Highlight'],
  },
];

export function recommendFontPairing(category: string): {
  mood: TypographyMood;
  heading: FontOption;
  subheading: FontOption;
  body: FontOption;
  highlight: FontOption;
} {
  const lower = category.toLowerCase();
  let mood: TypographyMood = 'Educational';

  if (lower.includes('story') || lower.includes('testimoni') || lower.includes('appreciation')) {
    mood = 'Storytelling';
  } else if (lower.includes('promo') || lower.includes('special') || lower.includes('announcement')) {
    mood = 'Important Words / Highlight';
  } else if (lower.includes('daily') || lower.includes('team')) {
    mood = 'UGC';
  } else if (lower.includes('campaign') || lower.includes('whatsapp')) {
    mood = 'General / Aesthetic';
  }

  const byMood = (m: TypographyMood) =>
    STUDIO_FONT_LIBRARY.find((f) => f.moods.includes(m)) || STUDIO_FONT_LIBRARY[4];

  return {
    mood,
    heading: byMood(mood),
    subheading: STUDIO_FONT_LIBRARY[5],
    body: STUDIO_FONT_LIBRARY[4],
    highlight: STUDIO_FONT_LIBRARY[10],
  };
}
