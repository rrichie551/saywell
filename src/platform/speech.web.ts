// Web preview: always the pretend recognizer (the web build is only for previews and screenshots).
import { createFakeEngine } from './speechFake';
export * from './speechTypes';
export const speech = createFakeEngine();
