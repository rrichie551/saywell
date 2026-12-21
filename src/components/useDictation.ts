import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { EMPTY_LIVE, flush, joinText, liveText, onResult, type Live } from '../core';
import { speech, type SpeechError } from '../platform/speech';

type Opts = { lang: string; onDeviceOnly: boolean; maxSeconds: number };
type Done = { text: string; hitLimit: boolean; error?: SpeechError };

/**
 * Runs one stretch of talking into a note. Keeps the words that were already in the note (base),
 * shows new words as they come, restarts the recognizer quietly if the phone ends it early,
 * and stops by itself at the plan's time limit.
 */
export function useDictation(onDone: (d: Done) => void) {
  const [listening, setListening] = useState(false);
  const [level, setLevel] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [text, setText] = useState('');
  const want = useRef(false);
  const base = useRef('');
  const live = useRef<Live>(EMPTY_LIVE);
  const opts = useRef<Opts>({ lang: 'en-US', onDeviceOnly: false, maxSeconds: 120 });
  const startedAt = useRef(0);
  const restarts = useRef(0);
  const hitLimit = useRef(false);
  const lastError = useRef<SpeechError | undefined>(undefined);
  const tick = useRef<ReturnType<typeof setInterval> | null>(null);
  const doneRef = useRef(onDone);
  doneRef.current = onDone;

  const current = () => joinText(base.current, liveText(live.current));

  const finish = useCallback(() => {
    if (tick.current) clearInterval(tick.current);
    tick.current = null;
    want.current = false;
    live.current = flush(live.current);
    const t = current();
    setText(t);
    setListening(false);
    setLevel(0);
    doneRef.current({ text: t, hitLimit: hitLimit.current, error: lastError.current });
  }, []);

  const begin = useCallback(async () => {
    await speech.start({ lang: opts.current.lang, onDeviceOnly: opts.current.onDeviceOnly }, {
      onStart: () => {},
      onResult: (t, isFinal) => {
        live.current = onResult(live.current, t, isFinal);
        setText(current());
      },
      onVolume: (v) => setLevel(v),
      onError: (e) => {
        // Silence isn't a problem worth a message; everything else is.
        if (e !== 'no-speech') lastError.current = e;
        if (e !== 'no-speech' && e !== 'interrupted') want.current = false;
      },
      onEnd: () => {
        const secs = (Date.now() - startedAt.current) / 1000;
        if (want.current && secs < opts.current.maxSeconds - 1 && restarts.current < 40) {
          // The phone stopped listening on its own (a pause, or its own time limit). Carry on.
          restarts.current++;
          base.current = joinText(base.current, liveText(flush(live.current)));
          live.current = EMPTY_LIVE;
          void begin();
          return;
        }
        finish();
      },
    });
  }, [finish]);

  const start = useCallback(async (existing: string, o: Opts): Promise<'started' | 'denied'> => {
    if (want.current) return 'started';
    const ok = (await speech.hasPermission()) || (await speech.requestPermission());
    if (!ok) return 'denied';
    opts.current = o;
    base.current = existing;
    live.current = EMPTY_LIVE;
    restarts.current = 0;
    hitLimit.current = false;
    lastError.current = undefined;
    want.current = true;
    startedAt.current = Date.now();
    setText(existing);
    setElapsed(0);
    setListening(true);
    tick.current = setInterval(() => {
      const secs = (Date.now() - startedAt.current) / 1000;
      setElapsed(secs);
      if (secs >= o.maxSeconds && want.current) {
        hitLimit.current = true;
        want.current = false;
        speech.stop();
      }
    }, 250);
    await begin();
    return 'started';
  }, [begin]);

  const stop = useCallback(() => {
    if (!want.current && !listening) return;
    want.current = false;
    speech.stop();
  }, [listening]);

  // Leaving the app stops listening, so the microphone is never on in the background.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => { if (s !== 'active' && want.current) { want.current = false; speech.stop(); } });
    return () => { sub.remove(); if (want.current) speech.abort(); if (tick.current) clearInterval(tick.current); };
  }, []);

  return { listening, level, elapsed, text, start, stop };
}
