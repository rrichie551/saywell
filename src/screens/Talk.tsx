import React, { useEffect, useRef, useState } from 'react';
import { Linking, Platform, Pressable, ScrollView, Share, StyleSheet, Text, useWindowDimensions, View, type ScrollViewInstance } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import * as StoreReview from 'expo-store-review';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { canStartNote, formatClock, freeLeft, FREE_NOTES_PER_DAY, FREE_SECONDS, greeting, secondsLeftInNote, WARN_BEFORE_END, wordCount } from '../core';
import { MicButton } from '../components/MicButton';
import { readAloud, stopReading } from '../components/readAloud';
import { useDictation } from '../components/useDictation';
import type { SpeechError } from '../platform/speech';
import { useApp } from '../state/AppContext';
import { Action, Body, Button, Card, Hero, IconButton, LinkButton, Small, Title } from '../ui/kit';
import { Icon, Mark } from '../ui/Icon';
import { fonts, radius, space, TOUCH } from '../ui/theme';

type Notice =
  | { kind: 'permission' }
  | { kind: 'error'; error: SpeechError }
  | { kind: 'empty' }
  | { kind: 'length' }
  | null;

const ERROR_TEXT: Record<SpeechError, string> = {
  permission: 'Saywell needs the microphone to hear you.',
  'no-speech': "I didn't catch anything. Try again a little closer to the phone.",
  language: "This phone can't turn that language into text on the phone itself. You can choose another language, or allow your phone's speech service, in Settings.",
  network: "Your phone's speech service needs the internet right now. Check your Wi-Fi or mobile data and try again.",
  busy: 'The microphone is busy with another app. Close it and try again.',
  interrupted: 'A call or another app stopped the microphone. Tap to talk again.',
  unavailable: "Speech to text isn't turned on for this phone. You can turn it on in your phone's settings.",
  other: 'Something went wrong while listening. Please try again.',
};

export default function Talk() {
  const app = useApp();
  const { colors, type, data, isPro, draft, go } = app;
  const ins = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const [notice, setNotice] = useState<Notice>(null);
  const [reading, setReading] = useState(false);
  const scroller = useRef<ScrollViewInstance>(null);
  const noteId = useRef<string | undefined>(undefined);
  const talkStart = useRef(0);
  const budgetRef = useRef(0);

  const dict = useDictation(({ text, hitLimit, error }) => {
    const id = noteId.current;
    const secs = (Date.now() - talkStart.current) / 1000;
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    if (!id) return;
    if (!text.trim()) {
      app.discardEmpty(id);
      setNotice(error ? { kind: 'error', error } : { kind: 'empty' });
      return;
    }
    app.updateNote(id, text, secs);
    if (error && error !== 'interrupted') setNotice({ kind: 'error', error });
    else if (hitLimit && !isPro) setNotice({ kind: 'length' });
  });

  const now = Date.now();
  const left = freeLeft(data.usage, now);
  const shown = dict.listening ? dict.text : (draft?.text ?? '');
  const hasText = shown.trim().length > 0;
  const noteSecondsLeft = secondsLeftInNote(isPro, draft?.talkSeconds);

  useEffect(() => { if (dict.listening) scroller.current?.scrollToEnd({ animated: true }); }, [dict.text, dict.listening]);
  useEffect(() => () => stopReading(), []);

  async function toggle() {
    if (dict.listening) { dict.stop(); return; }
    stopReading();
    setReading(false);
    setNotice(null);
    let id: string;
    let existing = '';
    let budget: number;
    if (draft && draft.text.trim()) {
      // Adding to the note on screen.
      if (noteSecondsLeft <= 0) { setNotice({ kind: 'length' }); return; }
      id = draft.id;
      existing = draft.text;
      budget = noteSecondsLeft;
    } else if (draft) {
      id = draft.id; // an empty note already counted today
      budget = noteSecondsLeft;
    } else {
      if (!canStartNote(isPro, data.usage, now)) { go({ name: 'paywall', source: 'limit' }); return; }
      id = app.startNote();
      budget = secondsLeftInNote(isPro, 0);
    }
    budgetRef.current = budget;
    noteId.current = id;
    talkStart.current = Date.now();
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    const r = await dict.start(existing, { lang: data.prefs.lang, onDeviceOnly: data.prefs.onDeviceOnly, maxSeconds: budget });
    if (r === 'denied') {
      app.discardEmpty(id);
      setNotice({ kind: 'permission' });
    }
  }

  function delivered() {
    app.markDelivered();
    const n = data.prefs.delivered + 1;
    if (n === 3 && !data.prefs.reviewAsked) {
      app.setPrefs({ reviewAsked: true });
      setTimeout(() => { StoreReview.isAvailableAsync().then((ok) => { if (ok) void StoreReview.requestReview(); }).catch(() => {}); }, 1500);
    }
  }

  async function copy() {
    try { await Clipboard.setStringAsync(shown.trim()); } catch { app.showToast('Sorry, that didn’t copy. Please try again.'); return; }
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    app.showToast('Copied. Now paste it anywhere.');
    delivered();
  }

  async function share() {
    try {
      const r = await Share.share({ message: shown.trim() });
      if (r.action !== Share.dismissedAction) delivered();
    } catch { /* closed */ }
  }

  function read() {
    if (reading) { stopReading(); setReading(false); return; }
    setReading(true);
    readAloud(shown, data.prefs.lang, data.prefs.readSlow, () => setReading(false));
  }

  function newNote() {
    stopReading();
    setReading(false);
    setNotice(null);
    app.setDraft(undefined);
  }

  const landscape = width > height && height < 600;
  const compact = height < 760;
  const tiny = height < 700;
  const micSize = landscape ? Math.round(Math.min(120, height * 0.3)) : tiny ? 88 : compact ? Math.round(Math.max(96, Math.min(118, height * 0.15))) : Math.round(Math.max(112, Math.min(150, width * 0.34, height * 0.17)));
  const label = dict.listening ? 'Tap to stop' : hasText ? 'Keep talking' : 'Tap to talk';
  const secsLeftNow = Math.max(0, budgetRef.current - dict.elapsed);
  const showNudge = !isPro && hasText && !dict.listening && data.prefs.delivered >= 1 && !data.prefs.valueNudgeShown;

  const textArea = (
    <View style={{ flex: 1, minHeight: 0 }}>
      {!hasText && !dict.listening ? (
        <ScrollView testID="talk-empty" contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', paddingVertical: space.md }}>
          {tiny ? <Title>{greeting(now)}</Title> : <Hero>{greeting(now)}</Hero>}
          <Body soft style={{ marginTop: tiny ? space.sm : space.md, maxWidth: 520 }}>Tap the big button and say what you'd like to write. Saywell types it for you.</Body>
          {!tiny ? (
            <View style={[s.tip, { backgroundColor: colors.sunken }]}>
              <Small>Try saying “new line” or “question mark” as you talk.</Small>
            </View>
          ) : null}
        </ScrollView>
      ) : (
        <View style={{ flex: 1, marginTop: space.xs }}>
          <View style={s.metaRow}>
            {dict.listening ? (
              <View style={s.listeningTag} accessibilityLiveRegion="polite">
                <View style={[s.dot, { backgroundColor: colors.rec }]} />
                <Small style={{ color: colors.rec, fontFamily: fonts.bold }}>Listening</Small>
              </View>
            ) : <Small>{wordCount(shown)} {wordCount(shown) === 1 ? 'word' : 'words'} · saved</Small>}
            {dict.listening ? (
              <Small testID="timer" style={{ fontFamily: fonts.bold, color: !isPro && secsLeftNow <= WARN_BEFORE_END ? colors.rec : colors.inkSoft }}>
                {!isPro && secsLeftNow <= WARN_BEFORE_END ? `${Math.ceil(secsLeftNow)} seconds left` : formatClock(dict.elapsed)}
              </Small>
            ) : null}
          </View>
          <View style={[s.paper, { backgroundColor: colors.surface, borderColor: dict.listening ? colors.rec : colors.line }]}>
            <ScrollView ref={scroller} contentContainerStyle={{ padding: space.lg }}>
              <Text testID="transcript" selectable maxFontSizeMultiplier={1.4}
                style={{ fontFamily: fonts.body, fontSize: type.transcript, lineHeight: Math.round(type.transcript * 1.5), color: colors.ink }}>
                {shown || ' '}
                {dict.listening ? <Text style={{ color: colors.rec }}>  ▍</Text> : null}
              </Text>
            </ScrollView>
          </View>
          {!dict.listening ? (
            <>
              <View style={s.actions}>
                <Action compact={compact} testID="copy" icon="copy" label="Copy" onPress={copy} />
                <Action compact={compact} testID="share" icon="share" label="Share" onPress={share} />
                <Action compact={compact} testID="read" icon={reading ? 'pause' : 'speaker'} label={reading ? 'Stop' : 'Listen'} onPress={read} active={reading} />
              </View>
              <View style={s.links}>
                <LinkButton testID="edit" label="Fix a word" onPress={() => draft && go({ name: 'note', id: draft.id })} />
                <LinkButton testID="new-note" label="Start a new note" onPress={newNote} />
              </View>
            </>
          ) : null}
        </View>
      )}
    </View>
  );
  const messages = (<>
    {notice ? <NoticeCard notice={notice} onClose={() => setNotice(null)} /> : null}
  
  </>);
  const micArea = (
    <View style={landscape ? { width: micSize * 1.7, alignItems: 'center', justifyContent: 'center', paddingBottom: ins.bottom } : { alignItems: 'center', paddingBottom: ins.bottom + space.xs }}>
      <MicButton listening={dict.listening} level={dict.level} onPress={toggle} size={micSize} room={tiny ? 1.22 : compact ? 1.3 : 1.55} label={label}
        hint={dict.listening ? 'Stops listening and saves your note' : 'Starts listening. Speak, and your words appear as text.'} />
      {!notice && showNudge && !landscape ? (
        <Card testID="value-nudge" style={{ marginTop: space.xs, paddingVertical: space.sm, paddingHorizontal: space.md, alignSelf: 'stretch' }}>
        <Small style={{ color: colors.ink }}><Text style={{ fontFamily: fonts.bold }}>Glad that helped.</Text> Try Pro free for a week.</Small>
        <View style={{ flexDirection: 'row', gap: space.md, marginTop: 2 }}>
          <LinkButton testID="nudge-see" label="See Pro" onPress={() => { app.setPrefs({ valueNudgeShown: true }); go({ name: 'paywall', source: 'nudge' }); }} />
          <LinkButton testID="nudge-close" label="No thanks" color={colors.inkSoft} onPress={() => app.setPrefs({ valueNudgeShown: true })} />
        </View>
      </Card>
      ) : !isPro ? (
        <Pressable testID="quota" accessibilityRole="button" onPress={() => go({ name: 'paywall', source: 'home' })}
          accessibilityLabel={`${left} of ${FREE_NOTES_PER_DAY} free notes left today. Get unlimited notes.`}
          style={({ pressed }) => [s.quota, pressed && { opacity: 0.6 }]}>
          <Small>{left === 0 ? 'No free notes left today' : `${left} free ${left === 1 ? 'note' : 'notes'} left today`}</Small>
          <Small style={{ color: colors.accent, fontFamily: fonts.bold, textDecorationLine: 'underline' }}>Go unlimited</Small>
        </Pressable>
      ) : <View style={{ height: space.sm }} />}
    </View>
  );

  return (
    <View testID="talk" style={{ flex: 1, backgroundColor: colors.bg, paddingTop: ins.top }}>
      <View style={[s.column, { flex: 1 }]}>
        <View style={s.header}>
          <View style={s.brand} accessible accessibilityRole="header" accessibilityLabel="Saywell">
            <Mark size={36} bg={colors.ink} fg={colors.bg} />
            <Text maxFontSizeMultiplier={1.2} style={{ fontFamily: fonts.display, fontSize: 28, color: colors.ink, letterSpacing: -0.5 }}>Saywell</Text>
          </View>
          <View style={s.headerRight}>
            <Pressable testID="open-notes" accessibilityRole="button" accessibilityLabel="My notes" onPress={() => go({ name: 'notes' })}
              style={({ pressed }) => [s.pill, { borderColor: colors.line, backgroundColor: pressed ? colors.sunken : colors.surface }]}>
              <Icon name="notes" color={colors.ink} size={24} />
              <Text maxFontSizeMultiplier={1.25} style={{ fontFamily: fonts.bold, fontSize: type.small, color: colors.ink }}>Notes</Text>
            </Pressable>
            <IconButton testID="open-settings" icon="gear" label="Settings" onPress={() => go({ name: 'settings' })} />
          </View>
        </View>

        {landscape ? (
          <View style={{ flex: 1, flexDirection: 'row', gap: space.lg }}>
            <View style={{ flex: 1 }}>{textArea}{messages}</View>
            {micArea}
          </View>
        ) : (<>{textArea}{messages}{micArea}</>)}
      </View>
    </View>
  );

  function NoticeCard({ notice, onClose }: { notice: NonNullable<Notice>; onClose: () => void }) {
    let text = '';
    let action: React.ReactNode = null;
    if (notice.kind === 'permission') {
      text = Platform.OS === 'ios'
        ? 'Saywell can’t hear you yet. Turn on Microphone and Speech Recognition for Saywell in Settings.'
        : 'Saywell can’t hear you yet. Turn on the microphone for Saywell in Settings.';
      action = <Button testID="open-system-settings" label="Open Settings" variant="accent" onPress={() => Linking.openSettings()} />;
    } else if (notice.kind === 'empty') {
      text = ERROR_TEXT['no-speech'];
    } else if (notice.kind === 'error') {
      text = ERROR_TEXT[notice.error];
      if (notice.error === 'language') action = <Button label="Open Saywell settings" variant="quiet" onPress={() => go({ name: 'settings' })} />;
    } else if (notice.kind === 'length') {
      text = `Free notes hold up to ${FREE_SECONDS / 60} minutes of talking, and this one is full. Your words are saved. With Pro, a note can run for 30 minutes.`;
      action = <Button testID="length-pro" label="See Saywell Pro" variant="accent" onPress={() => go({ name: 'paywall', source: 'length' })} />;
    }
    return (
      <Card testID={`notice-${notice.kind}`} style={{ marginTop: space.sm, padding: space.md, gap: space.sm }}>
        <View style={{ flexDirection: 'row', gap: space.sm, alignItems: 'flex-start' }}>
          <Body style={{ flex: 1 }}>{text}</Body>
          <Pressable accessibilityRole="button" accessibilityLabel="Close message" onPress={onClose} hitSlop={8} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center', marginTop: -8, marginRight: -8 }}>
            <Icon name="close" color={colors.inkSoft} size={24} />
          </Pressable>
        </View>
        {action}
      </Card>
    );
  }
}

const s = StyleSheet.create({
  column: { width: '100%', maxWidth: 680, alignSelf: 'center', paddingHorizontal: space.lg },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: TOUCH + 12 },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: TOUCH - 4, paddingHorizontal: 16, borderRadius: radius.pill, borderWidth: 1.5 },
  tip: { marginTop: space.lg, borderRadius: radius.md, paddingVertical: space.sm, paddingHorizontal: space.md, alignSelf: 'flex-start' },
  metaRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: 32, marginBottom: 6 },
  listeningTag: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  paper: { flex: 1, borderRadius: radius.lg, borderWidth: 1.5, overflow: 'hidden', minHeight: 76 },
  actions: { flexDirection: 'row', gap: space.sm, marginTop: space.md },
  links: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 2 },
  quota: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: 10, minHeight: 44, alignItems: 'center', paddingHorizontal: 12 },
});
