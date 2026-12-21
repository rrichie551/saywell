# Saywell: Easy Voice Typing

A calm, very simple voice-to-text app for older adults and anyone who finds typing hard.
Tap the big button, talk, and your words appear in big, clear text. Copy, share or listen with one tap.

- **Speech:** [expo-speech-recognition](https://github.com/jamsch/expo-speech-recognition). On the phone itself when the phone supports it for that language, otherwise Apple's or Google's speech service (same as keyboard dictation). Saywell has no server and never receives audio or notes. "Only on this phone" forces on-device.
- **Notes:** one JSON file in the app's documents folder (`src/platform/store.ts`). No account.
- **Payments:** RevenueCat (`src/purchases`). Entitlement `pro`, offering `default`, packages `$rc_monthly`, `$rc_annual` (7-day trial), `$rc_lifetime`. Store builds without a RevenueCat key never unlock Pro; only test builds (`EXPO_PUBLIC_E2E=1`) and the web preview pretend to buy.
- **Free plan:** 5 new notes a day, each up to 2 minutes of talking (`src/core/limits.ts`). Pro: unlimited, 30 minutes, search, save all notes to a file. Copying, sharing, reading aloud and all accessibility settings are always free.
- **Paywall moments** (never a popup in the middle of talking): a small card after the first copy or share, the daily limit, a full note, search and export, and the Upgrade row in Settings. Every paywall has a large "Not now".
- **Accessibility:** Atkinson Hyperlegible body type, three text sizes on top of the system size, high contrast, 56pt touch targets, screen reader labels, Reduce Motion respected, read aloud with a slow option.

## Develop

```bash
npm ci
npm run check        # TypeScript + unit tests
npm run e2e          # web preview: 20-step journey + every screen at 11 sizes and 2 text sizes
npx expo run:ios     # needs a Mac; speech recognition needs a real device or simulator with a mic
```

Preview any screen in a browser: `npx expo start --web`, then open `/?demo=talk` (also `welcome`, `talk-empty`, `notes`, `note`, `settings`, `language`, `privacy`, `paywall&source=limit`; add `&pro=1`, `&size=largest`, `&contrast=1`).

Store images: `npm run export:web && cd e2e && node store-shots.mjs ../dist-web ..` writes `store/` and the website images in `landing/assets/`.

## CI (GitHub Actions)

`.github/workflows/test.yml` runs unit tests, the web journey and layout checks, a release Android build, the Maestro flow in `.maestro/smoke.yaml` on three Android emulators (Pixel 7, Nexus 4 small phone, Pixel Tablet) and three iOS simulators (iPhone SE, iPhone 16 Pro Max, iPad Pro 13"). Screenshots are pushed to the `ci-results` branch.

## Launch

See `docs/LAUNCH_CHECKLIST.md`, `docs/STORE_LISTING.md` and `docs/GROWTH_PLAN.md`. The website is in `landing/`. Links and the support address are placeholders in `src/config/links.ts`.
