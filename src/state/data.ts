import type { Note, Usage } from '../core';
import type { TextSize } from '../ui/theme';

export type Prefs = {
  onboarded: boolean;
  textSize: TextSize;
  contrast: boolean;
  lang: string;
  onDeviceOnly: boolean;
  readSlow: boolean;
  firstOpenAt: number;
  /** Times a note was copied or shared: the moments someone got what they came for. */
  delivered: number;
  valueNudgeShown: boolean;
  reviewAsked: boolean;
};

export type Data = { v: 1; prefs: Prefs; notes: Note[]; usage?: Usage; draftId?: string };

export const DEFAULT_PREFS: Prefs = {
  onboarded: false,
  textSize: 'larger',
  contrast: false,
  lang: 'en-US',
  onDeviceOnly: false,
  readSlow: true,
  firstOpenAt: 0,
  delivered: 0,
  valueNudgeShown: false,
  reviewAsked: false,
};

export function parseData(raw: string | null, fallbackLang: string): Data {
  const base: Data = { v: 1, prefs: { ...DEFAULT_PREFS, lang: fallbackLang }, notes: [] };
  if (!raw) return base;
  try {
    const d = JSON.parse(raw) as Partial<Data>;
    const notes = Array.isArray(d.notes)
      ? d.notes.filter((n) => n && typeof n.id === 'string' && typeof n.text === 'string')
      : [];
    return { v: 1, prefs: { ...base.prefs, ...(d.prefs ?? {}) }, notes, usage: d.usage, draftId: d.draftId };
  } catch {
    return base;
  }
}
