export type Note = { id: string; text: string; createdAt: number; updatedAt: number; /** Seconds spent talking into this note, for the free plan's per-note limit. */ talkSeconds?: number };

export function newId(now: number, rand: () => number = Math.random): string {
  return `${now.toString(36)}-${Math.floor(rand() * 1e9).toString(36)}`;
}

/** First line of a note, trimmed for a list. */
export function titleOf(text: string, max = 60): string {
  const line = text.trim().split('\n')[0] ?? '';
  if (line.length <= max) return line;
  const cut = line.slice(0, max);
  const sp = cut.lastIndexOf(' ');
  return (sp > max * 0.6 ? cut.slice(0, sp) : cut).replace(/[,;:\s]+$/, '') + '…';
}

export function sortNotes(notes: Note[]): Note[] {
  return [...notes].sort((a, b) => b.updatedAt - a.updatedAt);
}

export function searchNotes(notes: Note[], query: string): Note[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return sortNotes(notes);
  return sortNotes(notes.filter((n) => {
    const t = n.text.toLowerCase();
    return words.every((w) => t.includes(w));
  }));
}

const DAY = 86_400_000;

export function dayKey(ts: number): string {
  const d = new Date(ts);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function startOfDay(ts: number) {
  const d = new Date(ts);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

/** "Today, 3:40 PM", "Yesterday, 9:05 AM", "Monday, 2:10 PM", "March 3, 2026". Written out for easy reading. */
export function friendlyDate(ts: number, now: number, locale?: string): string {
  const time = new Date(ts).toLocaleTimeString(locale, { hour: 'numeric', minute: '2-digit' });
  const diff = Math.round((startOfDay(now) - startOfDay(ts)) / DAY);
  if (diff <= 0) return `Today, ${time}`;
  if (diff === 1) return `Yesterday, ${time}`;
  if (diff < 7) return `${new Date(ts).toLocaleDateString(locale, { weekday: 'long' })}, ${time}`;
  const sameYear = new Date(ts).getFullYear() === new Date(now).getFullYear();
  return new Date(ts).toLocaleDateString(locale, sameYear ? { month: 'long', day: 'numeric' } : { month: 'long', day: 'numeric', year: 'numeric' });
}

/** All notes as one plain text file, newest first. */
export function exportText(notes: Note[], now: number): string {
  return sortNotes(notes)
    .map((n) => `${friendlyDate(n.createdAt, now)}\n${n.text.trim()}`)
    .join('\n\n— — —\n\n');
}
