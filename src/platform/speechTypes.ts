export type SpeechWhere =
  | 'device' // recognized on the phone itself
  | 'apple' // sent to Apple's speech service
  | 'google' // sent to Google's speech service
  | 'unknown';

export type SpeechError = 'permission' | 'no-speech' | 'language' | 'network' | 'busy' | 'interrupted' | 'unavailable' | 'other';

export type SpeechHandlers = {
  onStart: () => void;
  onResult: (transcript: string, isFinal: boolean) => void;
  onVolume: (level: number) => void; // 0..1
  onEnd: () => void;
  onError: (e: SpeechError) => void;
};

export type StartOptions = { lang: string; onDeviceOnly: boolean };

export interface SpeechEngine {
  /** Asks for the microphone (and on iPhone, speech recognition). True when allowed. */
  requestPermission(): Promise<boolean>;
  hasPermission(): Promise<boolean>;
  /** Where speech for this language will be processed. */
  where(lang: string, onDeviceOnly: boolean): Promise<SpeechWhere>;
  start(opts: StartOptions, h: SpeechHandlers): Promise<void>;
  stop(): void;
  abort(): void;
}
