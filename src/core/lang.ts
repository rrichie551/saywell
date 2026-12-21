export type Lang = { tag: string; name: string };

/** Languages offered in the picker. The phone decides which it can actually recognize. */
export const LANGS: Lang[] = [
  { tag: 'en-US', name: 'English (US)' },
  { tag: 'en-GB', name: 'English (UK)' },
  { tag: 'en-IN', name: 'English (India)' },
  { tag: 'en-AU', name: 'English (Australia)' },
  { tag: 'en-CA', name: 'English (Canada)' },
  { tag: 'es-ES', name: 'Español (España)' },
  { tag: 'es-MX', name: 'Español (México)' },
  { tag: 'fr-FR', name: 'Français' },
  { tag: 'de-DE', name: 'Deutsch' },
  { tag: 'it-IT', name: 'Italiano' },
  { tag: 'pt-BR', name: 'Português (Brasil)' },
  { tag: 'nl-NL', name: 'Nederlands' },
  { tag: 'hi-IN', name: 'हिन्दी' },
  { tag: 'ja-JP', name: '日本語' },
  { tag: 'zh-CN', name: '中文 (简体)' },
];

/** Best match for the phone's language, falling back to US English. */
export function pickDefaultLang(deviceTags: string[]): string {
  for (const t of deviceTags) {
    const exact = LANGS.find((l) => l.tag.toLowerCase() === t.toLowerCase());
    if (exact) return exact.tag;
  }
  for (const t of deviceTags) {
    const base = t.split('-')[0]?.toLowerCase();
    const near = LANGS.find((l) => l.tag.split('-')[0]?.toLowerCase() === base);
    if (near) return near.tag;
  }
  return 'en-US';
}

export function langName(tag: string): string {
  return LANGS.find((l) => l.tag === tag)?.name ?? tag;
}
