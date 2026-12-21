import { DEFAULT_PREFS, parseData } from '../src/state/data';

describe('saved data', () => {
  it('starts fresh with the phone language', () => {
    const d = parseData(null, 'en-GB');
    expect(d.prefs).toEqual({ ...DEFAULT_PREFS, lang: 'en-GB' });
    expect(d.notes).toEqual([]);
  });
  it('survives broken files and keeps good notes', () => {
    expect(parseData('{not json', 'en-US').notes).toEqual([]);
    const d = parseData(JSON.stringify({ prefs: { textSize: 'largest' }, notes: [{ id: 'a', text: 'hi', createdAt: 1, updatedAt: 1 }, { bad: true }] }), 'en-US');
    expect(d.prefs.textSize).toBe('largest');
    expect(d.prefs.onboarded).toBe(false);
    expect(d.notes).toHaveLength(1);
  });
});
