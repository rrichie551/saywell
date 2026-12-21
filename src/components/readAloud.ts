import * as Speech from 'expo-speech';

let speaking = false;

export function isSpeaking() { return speaking; }

export function readAloud(text: string, lang: string, slow: boolean, onDone: () => void) {
  Speech.stop();
  if (!text.trim()) { onDone(); return; }
  speaking = true;
  const end = () => { speaking = false; onDone(); };
  Speech.speak(text, { language: lang, rate: slow ? 0.85 : 1, onDone: end, onStopped: end, onError: end });
}

export function stopReading() {
  Speech.stop();
  speaking = false;
}
