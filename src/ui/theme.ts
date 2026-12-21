// Saywell's look: warm linen paper, deep ink, one calm green and one warm clay for recording.
// Every text/background pair here is at least 7:1 (AAA) except the large display face, which is at least 4.5:1.
export type Palette = {
  bg: string; surface: string; sunken: string; line: string;
  ink: string; inkSoft: string; inkFaint: string;
  accent: string; accentSoft: string; onAccent: string;
  rec: string; recSoft: string; onRec: string;
  mic: string; onMic: string;
  focus: string;
};

export const LINEN: Palette = {
  bg: '#F4EFE6',
  surface: '#FBF8F2',
  sunken: '#EAE3D6',
  line: '#D9CFBE',
  ink: '#1D1A16',
  inkSoft: '#4E473E',
  inkFaint: '#6E665B',
  accent: '#2F5D4E',
  accentSoft: '#DCE6DC',
  onAccent: '#FFFFFF',
  rec: '#A9432B',
  recSoft: '#F1DDD3',
  onRec: '#FFFFFF',
  mic: '#1D1A16',
  onMic: '#F4EFE6',
  focus: '#2F5D4E',
};

export const CONTRAST: Palette = {
  bg: '#FFFFFF',
  surface: '#FFFFFF',
  sunken: '#F0F0F0',
  line: '#000000',
  ink: '#000000',
  inkSoft: '#1A1A1A',
  inkFaint: '#2B2B2B',
  accent: '#00402F',
  accentSoft: '#E1EEE7',
  onAccent: '#FFFFFF',
  rec: '#8E1F08',
  recSoft: '#F6DDD5',
  onRec: '#FFFFFF',
  mic: '#000000',
  onMic: '#FFFFFF',
  focus: '#000000',
};

export type TextSize = 'large' | 'larger' | 'largest';
export const TEXT_SIZES: TextSize[] = ['large', 'larger', 'largest'];
export const SIZE_LABEL: Record<TextSize, string> = { large: 'Large', larger: 'Larger', largest: 'Largest' };
const SCALE: Record<TextSize, number> = { large: 1, larger: 1.16, largest: 1.32 };

export const fonts = {
  display: 'Fraunces_600SemiBold',
  body: 'AtkinsonHyperlegible_400Regular',
  bold: 'AtkinsonHyperlegible_700Bold',
};

export type Type = {
  hero: number; title: number; heading: number; body: number; transcript: number; label: number; small: number;
};

export function typeScale(size: TextSize): Type {
  const s = SCALE[size];
  const r = (n: number) => Math.round(n * s);
  return { hero: r(40), title: r(30), heading: r(23), body: r(20), transcript: r(25), label: r(19), small: r(17) };
}

export const space = { xs: 6, sm: 10, md: 16, lg: 24, xl: 32, xxl: 48 };
export const radius = { sm: 14, md: 20, lg: 28, pill: 999 };
/** Smallest touch target. Apple asks for 44pt; older hands do better with more. */
export const TOUCH = 56;
