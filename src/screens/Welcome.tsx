import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { speech } from '../platform/speech';
import { useApp } from '../state/AppContext';
import { Body, Button, Hero, LinkButton, Screen, Small, Title } from '../ui/kit';
import { Icon, Mark } from '../ui/Icon';
import { fonts, radius, SIZE_LABEL, space, TEXT_SIZES, typeScale, type TextSize } from '../ui/theme';

/** Three short steps: what it does, a comfortable text size, and the microphone. */
export default function Welcome() {
  const { colors, data, setPrefs, replace } = useApp();
  const [step, setStep] = useState(0);
  const [asking, setAsking] = useState(false);

  const finish = () => { setPrefs({ onboarded: true }); replace({ name: 'talk' }); };

  async function allowMic() {
    setAsking(true);
    try { await speech.requestPermission(); } catch { /* the home screen explains if it's off */ }
    setAsking(false);
    finish();
  }

  const dots = (
    <View style={st.dots} accessibilityLabel={`Step ${step + 1} of 3`}>
      {[0, 1, 2].map((i) => <View key={i} style={[st.dot, { backgroundColor: i === step ? colors.ink : colors.line, width: i === step ? 28 : 10 }]} />)}
    </View>
  );

  if (step === 0) {
    return (
      <Screen testID="welcome-1" footer={<>{dots}<Button testID="welcome-next" label="Get started" onPress={() => setStep(1)} /></>}>
        <View style={{ flex: 1, justifyContent: 'center', paddingVertical: space.xl }}>
          <Mark size={72} bg={colors.ink} fg={colors.bg} />
          <Hero style={{ marginTop: space.xl }}>Just talk.{'\n'}Saywell writes it down.</Hero>
          <Body soft style={{ marginTop: space.lg }}>For texts, emails, letters and lists. No typing and no tiny keys. Big, clear words you can copy or send with one tap.</Body>
          <View style={[st.sample, { backgroundColor: colors.surface, borderColor: colors.line }]}>
            <View style={[st.sampleMic, { backgroundColor: colors.rec }]}><Icon name="mic" color="#fff" size={26} /></View>
            <Text maxFontSizeMultiplier={1.3} style={{ flex: 1, fontFamily: fonts.body, fontSize: 19, lineHeight: 27, color: colors.ink }}>“Running ten minutes late, save me a seat.”</Text>
          </View>
        </View>
      </Screen>
    );
  }

  if (step === 1) {
    return (
      <Screen testID="welcome-2" footer={<>{dots}<Button testID="welcome-next" label="This size is good" onPress={() => setStep(2)} /></>}>
        <View style={{ paddingTop: space.xl }}>
          <Title>Pick the text size that's easiest to read.</Title>
          <Small style={{ marginTop: space.sm }}>You can change it any time in Settings.</Small>
          <View style={{ gap: space.sm, marginTop: space.lg }} accessibilityRole="radiogroup">
            {TEXT_SIZES.map((t) => <SizeOption key={t} size={t} selected={data.prefs.textSize === t} onPress={() => setPrefs({ textSize: t })} />)}
          </View>
        </View>
      </Screen>
    );
  }

  return (
    <Screen testID="welcome-3" footer={<>{dots}
      <Button testID="allow-mic" label="Allow microphone" icon="mic" onPress={allowMic} busy={asking} />
      <LinkButton testID="welcome-skip" label="Not now" color={colors.inkSoft} onPress={finish} style={{ marginTop: space.xs }} />
    </>}>
      <View style={{ flex: 1, justifyContent: 'center', paddingVertical: space.xl }}>
        <View style={[st.badge, { backgroundColor: colors.accentSoft }]}><Icon name="lock" color={colors.accent} size={34} /></View>
        <Title style={{ marginTop: space.lg }}>Saywell listens only when you tap the button.</Title>
        <Body soft style={{ marginTop: space.md }}>Your phone turns your voice into words, on the phone itself whenever it can. Saywell has no account, never keeps a recording of your voice, and keeps your notes only on this phone.</Body>
        <Body soft style={{ marginTop: space.md }}>Your phone will ask you to allow the microphone next.</Body>
      </View>
    </Screen>
  );
}

function SizeOption({ size, selected, onPress }: { size: TextSize; selected: boolean; onPress: () => void }) {
  const { colors } = useApp();
  const t = typeScale(size);
  return (
    <Pressable testID={`size-${size}`} accessibilityRole="radio" accessibilityState={{ checked: selected }} accessibilityLabel={`${SIZE_LABEL[size]} text`} onPress={onPress}
      style={({ pressed }) => [st.size, { borderColor: selected ? colors.accent : colors.line, backgroundColor: selected ? colors.accentSoft : pressed ? colors.sunken : colors.surface, borderWidth: selected ? 2.5 : 1.5 }]}>
      <View style={{ flex: 1 }}>
        <Text maxFontSizeMultiplier={1.2} style={{ fontFamily: fonts.bold, fontSize: 16, color: selected ? colors.accent : colors.inkSoft, letterSpacing: 0.4 }}>{SIZE_LABEL[size].toUpperCase()}</Text>
        <Text maxFontSizeMultiplier={1.2} style={{ fontFamily: fonts.body, fontSize: t.transcript, lineHeight: Math.round(t.transcript * 1.35), color: colors.ink, marginTop: 4 }}>Dear Ann, see you Sunday.</Text>
      </View>
      <View style={[st.radio, { borderColor: selected ? colors.accent : colors.line, backgroundColor: selected ? colors.accent : 'transparent' }]}>
        {selected ? <Icon name="check" color="#fff" size={20} stroke={2.6} /> : null}
      </View>
    </Pressable>
  );
}

const st = StyleSheet.create({
  dots: { flexDirection: 'row', gap: 6, justifyContent: 'center', marginBottom: space.md },
  dot: { height: 10, borderRadius: 5 },
  sample: { flexDirection: 'row', alignItems: 'center', gap: space.md, marginTop: space.xl, padding: space.md, borderRadius: radius.lg, borderWidth: 1 },
  sampleMic: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
  badge: { width: 72, height: 72, borderRadius: 36, alignItems: 'center', justifyContent: 'center' },
  size: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.md, paddingHorizontal: space.lg, borderRadius: radius.lg, minHeight: 88 },
  radio: { width: 32, height: 32, borderRadius: 16, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
});
