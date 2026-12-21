import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { BackHandler } from 'react-native';
import { getLocales } from 'expo-localization';
import { countNote, newId, pickDefaultLang, type Note } from '../core';
import { readData, writeData } from '../platform/store';
import { getIsPro, initPurchases, onProChange } from '../purchases';
import { CONTRAST, LINEN, typeScale, type Palette, type Type } from '../ui/theme';
import { parseData, type Data, type Prefs } from './data';

export type PaywallSource = 'limit' | 'length' | 'search' | 'export' | 'nudge' | 'settings' | 'home' | 'demo';
export type Route =
  | { name: 'welcome' }
  | { name: 'talk' }
  | { name: 'notes' }
  | { name: 'note'; id: string }
  | { name: 'settings' }
  | { name: 'language' }
  | { name: 'privacy' }
  | { name: 'paywall'; source: PaywallSource };

export type DemoSetup = { data?: Data; route?: Route; isPro?: boolean };

type Ctx = {
  ready: boolean;
  data: Data;
  isPro: boolean;
  route: Route;
  colors: Palette;
  type: Type;
  go: (r: Route) => void;
  replace: (r: Route) => void;
  back: () => void;
  setPrefs: (p: Partial<Prefs>) => void;
  /** The note the home screen is writing into, if any. */
  draft: Note | undefined;
  setDraft: (id: string | undefined) => void;
  /** Starts a new note and counts it against today's free notes. Returns its id. */
  startNote: () => string;
  updateNote: (id: string, text: string, addSeconds?: number) => void;
  deleteNote: (id: string) => void;
  /** Removes a note nobody spoke into and gives the free note back. */
  discardEmpty: (id: string) => void;
  markDelivered: () => void;
  toast: string | null;
  showToast: (msg: string) => void;
};

const AppCtx = createContext<Ctx | null>(null);

export function AppProvider({ children, initial }: { children: React.ReactNode; initial?: DemoSetup }) {
  const deviceLang = useMemo(() => {
    try { return pickDefaultLang(getLocales().map((l) => l.languageTag)); } catch { return 'en-US'; }
  }, []);
  const [ready, setReady] = useState(false);
  const [data, setData] = useState<Data>(() => initial?.data ?? parseData(null, deviceLang));
  const [isPro, setIsPro] = useState(Boolean(initial?.isPro));
  const [stack, setStack] = useState<Route[]>([initial?.route ?? { name: 'talk' }]);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const loaded = useRef(false);

  useEffect(() => {
    let alive = true;
    (async () => {
      if (!initial?.data) {
        const d = parseData(await readData(), deviceLang);
        if (!d.prefs.firstOpenAt) d.prefs.firstOpenAt = Date.now();
        if (alive) {
          setData(d);
          if (!initial?.route && !d.prefs.onboarded) setStack([{ name: 'welcome' }]);
        }
      }
      loaded.current = true;
      if (alive) setReady(true);
      if (!initial) {
        await initPurchases();
        const pro = await getIsPro();
        if (alive) setIsPro(pro);
      }
    })();
    const off = onProChange((p) => setIsPro(p));
    return () => { alive = false; off(); };
  }, []);

  // Save after every change (the demo preview never saves).
  useEffect(() => {
    if (loaded.current && !initial) void writeData(JSON.stringify(data));
  }, [data]);

  const go = useCallback((r: Route) => setStack((s) => [...s, r]), []);
  const replace = useCallback((r: Route) => setStack((s) => [...s.slice(0, -1), r]), []);
  const back = useCallback(() => setStack((s) => (s.length > 1 ? s.slice(0, -1) : [{ name: 'talk' }])), []);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (stack.length > 1) { back(); return true; }
      return false;
    });
    return () => sub.remove();
  }, [stack.length, back]);

  const setPrefs = useCallback((p: Partial<Prefs>) => setData((d) => ({ ...d, prefs: { ...d.prefs, ...p } })), []);
  const setDraft = useCallback((id: string | undefined) => setData((d) => ({ ...d, draftId: id })), []);

  const startNote = useCallback(() => {
    const now = Date.now();
    const id = newId(now);
    setData((d) => ({
      ...d,
      draftId: id,
      usage: countNote(d.usage, now),
      notes: [...d.notes, { id, text: '', createdAt: now, updatedAt: now }],
    }));
    return id;
  }, []);

  const updateNote = useCallback((id: string, text: string, addSeconds = 0) => {
    setData((d) => ({ ...d, notes: d.notes.map((n) => (n.id === id ? { ...n, text, updatedAt: Date.now(), talkSeconds: (n.talkSeconds ?? 0) + addSeconds } : n)) }));
  }, []);

  const deleteNote = useCallback((id: string) => {
    setData((d) => ({ ...d, draftId: d.draftId === id ? undefined : d.draftId, notes: d.notes.filter((n) => n.id !== id) }));
  }, []);

  const discardEmpty = useCallback((id: string) => {
    setData((d) => {
      const n = d.notes.find((x) => x.id === id);
      if (!n || n.text.trim()) return d;
      const usage = d.usage && d.usage.started > 0 ? { ...d.usage, started: d.usage.started - 1 } : d.usage;
      return { ...d, usage, draftId: d.draftId === id ? undefined : d.draftId, notes: d.notes.filter((x) => x.id !== id) };
    });
  }, []);

  const markDelivered = useCallback(() => setData((d) => ({ ...d, prefs: { ...d.prefs, delivered: d.prefs.delivered + 1 } })), []);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 2600);
  }, []);

  const colors = data.prefs.contrast ? CONTRAST : LINEN;
  const type = useMemo(() => typeScale(data.prefs.textSize), [data.prefs.textSize]);
  const draft = data.draftId ? data.notes.find((n) => n.id === data.draftId) : undefined;

  const value: Ctx = {
    ready, data, isPro, route: stack[stack.length - 1]!, colors, type,
    go, replace, back, setPrefs, draft, setDraft, startNote, updateNote, deleteNote, discardEmpty, markDelivered, toast, showToast,
  };
  return <AppCtx.Provider value={value}>{children}</AppCtx.Provider>;
}

export function useApp(): Ctx {
  const c = useContext(AppCtx);
  if (!c) throw new Error('useApp outside AppProvider');
  return c;
}
