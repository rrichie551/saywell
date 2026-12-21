import React, { useEffect, useState } from 'react';
import { Platform, Pressable, StyleSheet, Switch, View } from 'react-native';
import { langName } from '../core';
import { speech, type SpeechWhere } from '../platform/speech';
import { useApp } from '../state/AppContext';
import { Body, Card, Heading, Screen, Small, Title, TopBar } from '../ui/kit';
import { Icon, type IconName } from '../ui/Icon';
import { fonts, radius, space, TOUCH } from '../ui/theme';

/** Says plainly, for this phone and this language, where speech is turned into text. */
export default function Privacy() {
  const { colors, data, back, setPrefs } = useApp();
  const [where, setWhere] = useState<SpeechWhere | null>(null);
  const lang = data.prefs.lang;

  useEffect(() => { speech.where(lang, data.prefs.onDeviceOnly).then(setWhere).catch(() => setWhere('unknown')); }, [lang, data.prefs.onDeviceOnly]);

  const service = Platform.OS === 'ios' ? 'Apple' : 'Google';
  const status = where === 'device'
    ? { icon: 'phone' as IconName, title: 'On this phone', text: `For ${langName(lang)}, your phone turns your voice into words by itself. Nothing you say leaves the phone.` }
    : where === 'apple' || where === 'google'
      ? { icon: 'globe' as IconName, title: `${where === 'apple' ? 'Apple' : 'Google'}'s speech service`, text: `For ${langName(lang)}, this phone sends the sound of your voice to ${where === 'apple' ? 'Apple' : 'Google'} to turn it into words, the same way the microphone key on your keyboard does. Saywell never receives it.` }
      : where === 'unknown' && data.prefs.onDeviceOnly
        ? { icon: 'lock' as IconName, title: 'On this phone only', text: `This phone can't do ${langName(lang)} by itself yet, so Saywell won't listen until you choose another language or turn the switch below off.` }
        : null;

  return (
    <Screen testID="privacy">
      <TopBar onBack={back} />
      <Title style={{ marginTop: space.xs }}>Where your words go</Title>
      {status ? (
        <Card testID="speech-where" style={{ marginTop: space.lg, gap: space.sm }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
            <View style={[st.badge, { backgroundColor: colors.accentSoft }]}><Icon name={status.icon} color={colors.accent} size={26} /></View>
            <Heading style={{ flex: 1 }}>{status.title}</Heading>
          </View>
          <Body>{status.text}</Body>
        </Card>
      ) : null}

      <View style={{ gap: space.lg, marginTop: space.xl }}>
        <Fact icon="notes" title="Your notes stay on this phone" text="They're saved only in Saywell on this phone. There's no account and no Saywell cloud. Deleting the app deletes them." />
        <Fact icon="mic" title="No recordings are kept" text="Saywell listens only while the big button is red. The sound of your voice is never saved." />
        <Fact icon="lock" title="Nothing is sold or tracked" text={`Saywell has no ads and no tracking. When you buy Pro, ${service} and our payment helper RevenueCat handle the payment.`} />
      </View>

      <Pressable testID="ondevice-toggle" accessibilityRole="switch" accessibilityState={{ checked: data.prefs.onDeviceOnly }} accessibilityLabel="Only turn speech into text on this phone"
        onPress={() => setPrefs({ onDeviceOnly: !data.prefs.onDeviceOnly })}
        style={({ pressed }) => [st.toggle, { borderColor: colors.line, backgroundColor: pressed ? colors.sunken : colors.surface }]}>
        <View style={{ flex: 1 }}>
          <Body style={{ fontFamily: fonts.bold }}>Only on this phone</Body>
          <Small>Never use {service}'s speech service. Some languages and older phones won't work with this on.</Small>
        </View>
        <Switch value={data.prefs.onDeviceOnly} onValueChange={(v) => setPrefs({ onDeviceOnly: v })} trackColor={{ true: colors.accent, false: colors.line }} thumbColor="#FFFFFF" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" />
      </Pressable>
    </Screen>
  );

  function Fact({ icon, title, text }: { icon: IconName; title: string; text: string }) {
    return (
      <View style={{ flexDirection: 'row', gap: space.md }}>
        <View style={[st.badge, { backgroundColor: colors.sunken }]}><Icon name={icon} color={colors.ink} size={24} /></View>
        <View style={{ flex: 1 }}>
          <Body style={{ fontFamily: fonts.bold }}>{title}</Body>
          <Small style={{ marginTop: 2 }}>{text}</Small>
        </View>
      </View>
    );
  }
}

const st = StyleSheet.create({
  badge: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  toggle: { flexDirection: 'row', alignItems: 'center', gap: space.md, marginTop: space.xl, padding: space.md, borderRadius: radius.md, borderWidth: 1, minHeight: TOUCH + 16 },
});
