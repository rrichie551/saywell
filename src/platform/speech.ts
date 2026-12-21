import { Platform } from 'react-native';
import { ExpoSpeechRecognitionModule } from 'expo-speech-recognition';
import type { SpeechEngine, SpeechError, SpeechHandlers, SpeechWhere, StartOptions } from './speechTypes';
import { createFakeEngine } from './speechFake';

export * from './speechTypes';

type Sub = { remove(): void };

async function androidHasOffline(lang: string): Promise<boolean> {
  try {
    const { installedLocales } = await ExpoSpeechRecognitionModule.getSupportedLocales({ androidRecognitionServicePackage: 'com.google.android.as' });
    const l = lang.toLowerCase();
    return installedLocales.some((x) => x.toLowerCase() === l || x.toLowerCase().split('-')[0] === l.split('-')[0]);
  } catch {
    return false;
  }
}

function mapError(code: string): SpeechError {
  switch (code) {
    case 'not-allowed': return 'permission';
    case 'no-speech':
    case 'speech-timeout': return 'no-speech';
    case 'language-not-supported': return 'language';
    case 'network': return 'network';
    case 'busy': return 'busy';
    case 'interrupted': return 'interrupted';
    case 'service-not-allowed': return 'unavailable';
    default: return 'other';
  }
}

function createNativeEngine(): SpeechEngine {
  let subs: Sub[] = [];
  const clear = () => { subs.forEach((s) => s.remove()); subs = []; };
  let onDeviceCache: Record<string, boolean> = {};

  async function useOnDevice(lang: string): Promise<boolean> {
    if (lang in onDeviceCache) return onDeviceCache[lang]!;
    let v = false;
    if (Platform.OS === 'ios') v = ExpoSpeechRecognitionModule.supportsOnDeviceRecognition();
    else if (Platform.OS === 'android') v = await androidHasOffline(lang);
    onDeviceCache[lang] = v;
    return v;
  }

  return {
    async requestPermission() {
      const r = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
      return r.granted;
    },
    async hasPermission() {
      try { return (await ExpoSpeechRecognitionModule.getPermissionsAsync()).granted; } catch { return false; }
    },
    async where(lang, onDeviceOnly): Promise<SpeechWhere> {
      if (await useOnDevice(lang)) return 'device';
      if (onDeviceOnly) return 'unknown';
      return Platform.OS === 'ios' ? 'apple' : 'google';
    },
    async start(o: StartOptions, h: SpeechHandlers) {
      clear();
      const device = await useOnDevice(o.lang);
      if (o.onDeviceOnly && !device) { h.onError('language'); h.onEnd(); return; }
      subs.push(ExpoSpeechRecognitionModule.addListener('start', () => h.onStart()));
      subs.push(ExpoSpeechRecognitionModule.addListener('result', (e) => {
        const t = e.results[0]?.transcript ?? '';
        h.onResult(t, e.isFinal);
      }));
      subs.push(ExpoSpeechRecognitionModule.addListener('volumechange', (e) => {
        // -2..10 from the recognizer; below 0 is silence.
        h.onVolume(Math.max(0, Math.min(1, e.value / 10)));
      }));
      subs.push(ExpoSpeechRecognitionModule.addListener('error', (e) => {
        if (e.error === 'aborted') return;
        h.onError(mapError(e.error));
      }));
      subs.push(ExpoSpeechRecognitionModule.addListener('end', () => { clear(); h.onEnd(); }));
      ExpoSpeechRecognitionModule.start({
        lang: o.lang,
        interimResults: true,
        continuous: true,
        maxAlternatives: 1,
        requiresOnDeviceRecognition: device,
        addsPunctuation: true,
        volumeChangeEventOptions: { enabled: true, intervalMillis: 120 },
        androidIntentOptions: { EXTRA_SPEECH_INPUT_COMPLETE_SILENCE_LENGTH_MILLIS: 8000, EXTRA_MASK_OFFENSIVE_WORDS: false },
        iosTaskHint: 'dictation',
        iosCategory: { category: 'playAndRecord', categoryOptions: ['defaultToSpeaker', 'allowBluetooth'], mode: 'measurement' },
      });
    },
    stop: () => ExpoSpeechRecognitionModule.stop(),
    abort: () => ExpoSpeechRecognitionModule.abort(),
  };
}

/** UI-test builds use a pretend recognizer so tests run on emulators without a microphone. */
export const speech: SpeechEngine = process.env.EXPO_PUBLIC_E2E === '1' ? createFakeEngine() : createNativeEngine();
