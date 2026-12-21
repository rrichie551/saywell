// A pretend recognizer for the web preview and UI tests (EXPO_PUBLIC_E2E=1). It "hears" a sentence
// word by word, so screens, timers and limits can be tested without a microphone.
import type { SpeechEngine, SpeechHandlers, StartOptions } from './speechTypes';

const LINES = [
  'Hi Margaret, thank you so much for the lovely flowers. They really brightened up the kitchen.',
  'Could you pick up milk, bread and the blood pressure tablets on your way home?',
  'Dear Dr. Patel, I would like to move my appointment on Thursday to the following week if possible.',
];

export function createFakeEngine(): SpeechEngine {
  let timer: ReturnType<typeof setInterval> | null = null;
  let h: SpeechHandlers | null = null;
  let words: string[] = [];
  let i = 0;
  let n = 0;
  const finish = (final: boolean) => {
    if (timer) clearInterval(timer);
    timer = null;
    const hh = h;
    h = null;
    if (!hh) return;
    if (final && i > 0) hh.onResult(words.slice(0, i).join(' '), true);
    hh.onEnd();
  };
  return {
    requestPermission: async () => true,
    hasPermission: async () => true,
    where: async () => 'device',
    async start(_o: StartOptions, handlers: SpeechHandlers) {
      h = handlers;
      words = (LINES[n++ % LINES.length] ?? '').split(' ');
      i = 0;
      handlers.onStart();
      timer = setInterval(() => {
        if (!h) return;
        if (i < words.length) {
          i++;
          h.onVolume(0.35 + 0.5 * Math.abs(Math.sin(i)));
          h.onResult(words.slice(0, i).join(' '), false);
        } else {
          h.onVolume(0);
        }
      }, 160);
    },
    stop: () => finish(true),
    abort: () => finish(false),
  };
}
