# Saywell — launch checklist

Work top to bottom. Steps marked **[OWNER]** are yours alone: they involve legal agreements, tax, banking, identity, money, or official declarations, and must be done by you in your own accounts. Everything else is setup you can do yourself or hand to a helper.

Nothing below has been done yet. Nothing has been submitted, bought, or published.

Copy for every store field is in `STORE_LISTING.md`. The website is in `landing/`.

Quick reference:
- Bundle id / package: `com.saywellapp.app`
- App Store products: `saywell_pro_monthly`, `saywell_pro_annual`, `saywell_pro_lifetime`
- Play products: subscription `saywell_pro` with base plans `monthly` and `annual` (offer `free-week`), one-time product `saywell_pro_lifetime`
- RevenueCat: entitlement `pro`, offering `default`, packages `$rc_monthly`, `$rc_annual`, `$rc_lifetime`
- Env vars: `EXPO_PUBLIC_REVENUECAT_IOS_KEY`, `EXPO_PUBLIC_REVENUECAT_ANDROID_KEY`

---

## Phase 0 — Accounts and paperwork

- [ ] **[OWNER]** Apple: in App Store Connect > Business, accept the **Paid Apps Agreement**, and complete **tax forms** and **banking**. Subscriptions cannot go live (or even be tested properly) until this shows "Active".
- [ ] **[OWNER]** Google Play: in Play Console, finish **identity verification**, create a **payments profile / merchant account**, and complete tax information.
- [ ] **[OWNER]** Check your Play developer account type. If it is a **personal account created after November 2023**, Google requires a **closed test with at least 12 testers opted in for 14 days in a row** before you can apply for production access. Start that closed test as early as possible (Phase 6); it sets the Android launch date.
- [ ] **[OWNER]** Decide on the domain (saywell.app is a placeholder and has not been bought) and buy it if you want it. Any domain works; you'll update one file (Phase 8).
- [ ] **[OWNER]** Set up the support email address on that domain (or any address you will actually check). If it isn't `hello@saywell.app`, search-and-replace it in `src/config/links.ts`, `landing/*.html`, and `STORE_LISTING.md`.
- [ ] Replace `[Your company name]`, `[Postal address]`, and `[Your country or state]` in `landing/privacy.html` and `landing/terms.html`.

## Phase 1 — App records

### Apple
- [ ] In Certificates, Identifiers & Profiles, register the App ID `com.saywellapp.app` (EAS can also create it for you on the first build). No special capabilities are needed beyond In-App Purchase (on by default).
- [ ] In App Store Connect > Apps > New App: platform iOS, name **Saywell: Easy Voice Typing**, primary language English (U.S.), bundle ID `com.saywellapp.app`, SKU `saywell-ios-1`, full access.
- [ ] Copy the app's **Apple ID** (a number under App Information) into `eas.json` > `submit.production.ios.ascAppId` (it currently says `REPLACE_WITH_APP_STORE_CONNECT_APP_ID`).
- [ ] App Information: category Productivity / Utilities; content rights (no third-party content); privacy policy URL `https://[your domain]/privacy`.

### Google Play
- [ ] Play Console > Create app: name **Saywell: Easy Voice Typing**, default language English (United States), App, Free (with in-app purchases), accept the declarations.
- [ ] The package name `com.saywellapp.app` is fixed by the first uploaded build. Google only lets you create in-app products **after** a build that includes the billing library has been uploaded, so do Phase 4 (first Android build, uploaded to internal testing) before the Play part of Phase 2.

## Phase 2 — Products

### App Store Connect
- [ ] Monetization > Subscriptions > create subscription group **Saywell Pro** (localised group name "Saywell Pro").
- [ ] In the group, create:
  - `saywell_pro_annual` — reference name "Pro Yearly", duration 1 year, price $39.99 (USD base; let Apple set other countries), display name and description from STORE_LISTING.md.
  - `saywell_pro_monthly` — reference name "Pro Monthly", duration 1 month, price $6.99.
  - Order inside the group: Annual first, Monthly second.
- [ ] On `saywell_pro_annual`, add an **Introductory Offer**: Free, 1 week, all countries, no end date.
- [ ] Monetization > In-App Purchases > create **Non-Consumable** `saywell_pro_lifetime`, reference name "Pro Lifetime", price $79.99.
- [ ] For all three: add the review screenshot (the Saywell Pro screen) and review notes ("Unlocks Saywell Pro; see App Review notes"). Status should become "Ready to Submit".
- [ ] Turn on **Family Sharing** only if you want it (it can't be turned off later). Leaving it off is fine.

### Google Play Console (after the first build is uploaded)
- [ ] Monetize > Products > Subscriptions > create `saywell_pro`, name "Saywell Pro", benefits from STORE_LISTING.md.
  - Base plan `monthly`: auto-renewing, 1 month, $6.99, all countries; activate.
  - Base plan `annual`: auto-renewing, 1 year, $39.99; activate.
  - On `annual`, add offer `free-week`: eligibility "New customer acquisition — never had this subscription", phase: free trial, 7 days; activate.
- [ ] Monetize > Products > In-app products > create `saywell_pro_lifetime`, name and description from STORE_LISTING.md, $79.99; activate.

## Phase 3 — RevenueCat

- [ ] Create project **Saywell**.
- [ ] Add the **App Store** app: bundle ID `com.saywellapp.app`. Upload an **In-App Purchase Key** (.p8, from App Store Connect > Users and Access > Integrations > In-App Purchase) with its Key ID and Issuer ID. Add the App-Specific Shared Secret too if RevenueCat asks for it.
- [ ] In App Store Connect > App Information, set **App Store Server Notifications** (Production and Sandbox, Version 2) to the URL RevenueCat gives you.
- [ ] Add the **Play Store** app: package `com.saywellapp.app`. Follow RevenueCat's guide to create a Google Cloud **service account**, upload its JSON key to RevenueCat, and invite it in Play Console > Users and permissions with "View financial data" and "Manage orders and subscriptions". Set up **Real-time developer notifications** (Pub/Sub topic) as RevenueCat describes. Service account access can take up to 36 hours to start working.
- [ ] Products: import or add `saywell_pro_monthly`, `saywell_pro_annual`, `saywell_pro_lifetime` (App Store) and `saywell_pro:monthly`, `saywell_pro:annual`, `saywell_pro_lifetime` (Play).
- [ ] Entitlement: create **`pro`** and attach all six products.
- [ ] Offering: create **`default`**, mark it **Current**, and add packages:
  - `$rc_monthly` → `saywell_pro_monthly` / `saywell_pro:monthly`
  - `$rc_annual` → `saywell_pro_annual` / `saywell_pro:annual`
  - `$rc_lifetime` → `saywell_pro_lifetime` / `saywell_pro_lifetime`
- [ ] Copy the two **public SDK keys** (Project settings > API keys; they start with `appl_` and `goog_`). These are public keys meant to ship inside the app; never use a secret key here.
- [ ] Optional but recommended for the growth plan: in RevenueCat, check that the paywall source (limit, length, search, export, nudge, settings, home) reaches RevenueCat, so you can see which moment sells. If the app doesn't send it yet, note it for 1.1.

## Phase 4 — Build

- [ ] Add the keys as EAS environment variables (production environment):
  ```
  npx eas-cli@latest env:create --name EXPO_PUBLIC_REVENUECAT_IOS_KEY --value appl_XXXX --environment production --visibility plaintext
  npx eas-cli@latest env:create --name EXPO_PUBLIC_REVENUECAT_ANDROID_KEY --value goog_XXXX --environment production --visibility plaintext
  ```
  (`EXPO_PUBLIC_` values are compiled into the app, so "plaintext" visibility is accurate. Add them to the `preview` environment too if you build test versions with that profile.)
- [ ] Check `app.json`: version `1.0.0`, iOS `buildNumber` / Android `versionCode` (EAS auto-increments in the production profile), icon, splash.
- [ ] Build both apps:
  ```
  npx eas-cli@latest build --platform all --profile production
  ```
  Let EAS create and manage signing credentials when asked (iOS distribution certificate and provisioning profile; Android upload keystore). **Back up** the Android keystore EAS creates (`npx eas-cli@latest credentials`): losing it means you cannot update the app.
- [ ] Android: check the generated manifest does not request `com.google.android.gms.permission.AD_ID`. If it appears, add it to `android.blockedPermissions` in `app.json` and rebuild, so the Play "Advertising ID" declaration can honestly say No.

## Phase 5 — Test builds

- [ ] iOS: `npx eas-cli@latest submit --platform ios --latest`, then add yourself (and a few family members) as **TestFlight** internal testers.
- [ ] Android: the **first** AAB must be uploaded by hand: Play Console > Testing > Internal testing > Create release > upload the `.aab` from the EAS build page. After that, `npx eas-cli@latest submit --platform android --latest` works (it needs a Play service account key in EAS; `eas.json` already targets the internal track as a draft).
- [ ] Now create the Play products (Phase 2, Google part).

## Phase 6 — Real-device testing

Use a real iPhone and a real Android phone. Simulators don't do real speech recognition or purchases properly.

Speech:
- [ ] First run: welcome, microphone permission, speech-recognition permission (iPhone). Then deny permission on a fresh install and check the "Open Settings" path works.
- [ ] Dictate a few sentences in English with spoken punctuation: "comma", "period", "full stop", "question mark", "new line", "new paragraph".
- [ ] Settings > Where your words go: check what the screen says about where speech is processed on each phone.
- [ ] **Airplane-mode test**, "Only on this phone" **off**: turn on airplane mode, dictate. Expected: works on phones/languages with on-device support; otherwise a clear message (no hang, no crash).
- [ ] Airplane mode, "Only on this phone" **on**: same, and check a language without on-device support shows the language message instead of trying the network.
- [ ] Network on, "Only on this phone" off: check a language that needs the network (try Hindi or Dutch on an older phone).
- [ ] Try 2–3 other languages from the list.
- [ ] Free limits: start 5 notes in one day; the 6th opens the Pro screen. Talk past 1:45 in a note to see the seconds-left line and the 2-minute stop. "Keep talking" in the same note does not use up a new note.
- [ ] Copy, Share (Messages, Mail, WhatsApp), Listen (normal and slow), Fix a word, Notes list, Delete.
- [ ] Accessibility: Large / Larger / Largest, High contrast, Reduce Motion on, VoiceOver (iPhone) and TalkBack (Android) through the whole flow, and the phone's own largest text setting.
- [ ] After the 3rd copy or share, the rating prompt may appear (iOS shows it at most a few times a year; in TestFlight it does not appear, which is normal).

Purchases (sandbox):
- [ ] iPhone: on the device, sign in to a **Sandbox Apple Account** (create one in App Store Connect > Users and Access > Sandbox; on the phone: Settings > Developer or Settings > App Store > Sandbox Account). Sandbox time runs fast (a 1-week trial and 1-year renewal last minutes to an hour).
- [ ] Android: add your Google account under Play Console > Settings > **License testing**, and install from the internal testing link.
- [ ] Buy the yearly plan: check the free-week wording, the price in the sheet, that Pro unlocks, and the trial shows in RevenueCat's customer view.
- [ ] Let the trial convert; check renewal appears in RevenueCat.
- [ ] Buy monthly on a second sandbox/test account; buy lifetime on a third.
- [ ] Delete and reinstall, then **Restore purchases** (from Settings and from the Pro screen). Pro should come back.
- [ ] Cancel from "Manage subscription" in Settings; Pro stays until the period ends, then turns off.
- [ ] "I have a code" (iPhone) and "Redeem a code" (Android) open the right system screens. (Redeeming real offer codes generally can't be done in sandbox; test one real code after release.)
- [ ] Check every paywall entry point opens the Pro screen and can be closed: 6th note, 2-minute limit, Search, Save all notes, Settings row, home notes-left line, the one-time nudge.

## Phase 7 — Store listings

### App Store Connect (version 1.0 page)
- [ ] Paste name, subtitle, promotional text, description, keywords, What's New, support URL (`https://[domain]/help`), marketing URL (`https://[domain]/`) from STORE_LISTING.md.
- [ ] Upload screenshots. The task plan expects them in a `store/` folder in the app project; that folder doesn't exist yet. Make the 6 screenshots with the captions in STORE_LISTING.md (6.9" iPhone required; 13" iPad too while `supportsTablet` is true).
- [ ] Terms: Apple requires a link to your Terms of Use (EULA) for subscriptions. It is in the description already; you can also paste it under App Information > License Agreement, or use Apple's standard EULA.
- [ ] **[OWNER]** App Privacy questionnaire (answers in STORE_LISTING.md). You are making a legal declaration; check it matches the final build and RevenueCat's current guidance.
- [ ] **[OWNER]** Age rating questionnaire (expected 4+).
- [ ] **[OWNER]** **Export compliance**: `app.json` sets `usesNonExemptEncryption: false` (the app uses only standard HTTPS). Confirm that is true for your build when App Store Connect asks.
- [ ] Attach the three in-app purchases to version 1.0 (In-App Purchases and Subscriptions section on the version page). First-time IAPs must be submitted with an app version.
- [ ] App Review information: contact name, phone, email, and the review notes from STORE_LISTING.md. Sign-in required: No.

### Google Play Console
- [ ] Main store listing: title, short description, full description, app icon (512 x 512), feature graphic (1024 x 500), phone screenshots, category, contact email, website.
- [ ] **[OWNER]** App content: Privacy policy URL; Ads (No); App access (all features available without login); **Content rating questionnaire** (IARC); Target audience (18+); **Data safety** (answers and the audio judgement call in STORE_LISTING.md); Advertising ID (No, if Phase 4 check passes); Government apps (No); Financial features (No); Health apps (No).
- [ ] Store settings: tags (see STORE_LISTING.md), contact details.

## Phase 8 — Website

- [ ] Add images to `landing/assets/`: `icon.png` (already copied from the app), `shot-1.png`, `shot-2.png`, `shot-3.png` (portrait phone screenshots: home with a note, live listening, Copy/Share/Listen), and `og.png` (1200 x 630, for link previews).
- [ ] Replace the store button links (`href="#"`, four of them in `index.html`) with your real App Store and Google Play URLs once the listings exist. Ideally use Apple's and Google's official badge artwork, which their brand guidelines prefer over text buttons.
- [ ] Host for free on **Cloudflare Pages**: Workers & Pages > Create > Pages > Upload assets, and upload the `landing/` folder (or connect a Git repository). Or from a terminal: `npx wrangler pages deploy landing --project-name saywell`.
- [ ] Add your custom domain in the Pages project (Custom domains). Cloudflare serves `privacy.html` at `/privacy`, `terms.html` at `/terms`, and `help.html` at `/help`, which is what the app links to.
- [ ] Update `src/config/links.ts` in the app if the domain is not `https://saywell.app` (`SITE` and `SUPPORT_EMAIL`), then rebuild. Also update the canonical/OG URLs and JSON-LD in `landing/*.html`, `robots.txt` and `sitemap.xml`.
- [ ] Optional privacy upgrade: self-host the two fonts instead of loading them from Google Fonts, then remove the Google Fonts sentence from the privacy policy.
- [ ] Add the site to Google Search Console and Bing Webmaster Tools and submit `sitemap.xml`.
- [ ] Open every page on a phone: check the privacy, terms and help links from inside the app actually load.

## Phase 9 — Submit

- [ ] **[OWNER]** iOS: Add for Review > Submit. Answer the advertising identifier question (No). Choose manual release so you control launch day.
- [ ] **[OWNER]** Android: if your account needs it, run the closed test (12+ testers, 14 days), then apply for production access. Create a production release with the same build, roll out to 100% (or staged), and send for review.
- [ ] While in review, prepare launch week (see GROWTH_PLAN.md).

## Phase 10 — After approval

- [ ] Generate the **App Store offer codes** for the 20% accessibility discount (details in STORE_LISTING.md): one-time-use codes, yearly "pay up front" $31.99 for 1 year, monthly "pay as you go" $5.59 for 12 months. Download the code files and keep them somewhere private.
- [ ] Decide how to give the Android discount (Play promo codes give a free period, not a percentage; see STORE_LISTING.md). Update the Android wording in the Play description and help page to match exactly.
- [ ] Redeem one real offer code yourself to check the flow end to end.
- [ ] Release the iOS version (manual release) and the Android production rollout on the same day.
- [ ] Put the real store links on the website (Phase 8) and in your launch posts.
- [ ] Watch RevenueCat and both consoles daily for the first week: crashes, purchase errors, refunds, reviews to answer.
