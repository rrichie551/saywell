import React from 'react';
import { Linking, Pressable, Share, StyleSheet, Switch, Text, View } from 'react-native';
import Constants from 'expo-constants';
import { exportText, langName } from '../core';
import { LINKS } from '../config/links';
import { DISCOUNT_BODY, DISCOUNT_SUBJECT, emailUs } from '../platform/mail';
import { manageSubscription, restore } from '../purchases';
import { useApp } from '../state/AppContext';
import { Body, Button, Card, Heading, Screen, Small, Title, TopBar } from '../ui/kit';
import { Icon, type IconName } from '../ui/Icon';
import { fonts, radius, SIZE_LABEL, space, TEXT_SIZES, TOUCH } from '../ui/theme';

export default function Settings() {
  const app = useApp();
  const { colors, type, data, isPro, back, go, setPrefs } = app;
  const p = data.prefs;

  const exportAll = async () => {
    if (!isPro) { go({ name: 'paywall', source: 'export' }); return; }
    const notes = data.notes.filter((n) => n.text.trim());
    if (!notes.length) { app.showToast('There are no notes to save yet.'); return; }
    try { await Share.share({ title: 'My Saywell notes', message: exportText(notes, Date.now()) }); } catch { /* closed */ }
  };

  const doRestore = async () => {
    const ok = await restore();
    app.showToast(ok ? 'Welcome back. Pro is on.' : 'No earlier purchase was found for this account.');
  };

  return (
    <Screen testID="settings">
      <TopBar onBack={back} />
      <Title style={{ marginTop: space.xs }}>Settings</Title>

      {isPro ? (
        <Card style={[st.pro, { backgroundColor: colors.accentSoft, borderColor: colors.accent }]}>
          <Heading style={{ color: colors.accent }}>You have Saywell Pro</Heading>
          <Small>Unlimited notes, long notes, search and saving to a file. Thank you for keeping Saywell going.</Small>
          <Button label="Manage subscription" variant="quiet" onPress={() => manageSubscription()} style={{ marginTop: space.sm }} />
        </Card>
      ) : (
        <Pressable testID="settings-upgrade" accessibilityRole="button" accessibilityLabel="Get Saywell Pro. First week free." onPress={() => go({ name: 'paywall', source: 'settings' })}
          style={({ pressed }) => [st.pro, st.proRow, { backgroundColor: colors.ink, opacity: pressed ? 0.92 : 1 }]}>
          <View style={{ flex: 1 }}>
            <Text maxFontSizeMultiplier={1.3} style={{ fontFamily: fonts.display, fontSize: type.heading + 2, color: colors.bg }}>Saywell Pro</Text>
            <Text maxFontSizeMultiplier={1.3} style={{ fontFamily: fonts.body, fontSize: type.small, lineHeight: type.small * 1.4, color: colors.bg, opacity: 0.85, marginTop: 2 }}>Unlimited notes, up to 30 minutes each. First week free.</Text>
          </View>
          <Icon name="chevron" color={colors.bg} size={28} />
        </Pressable>
      )}

      <Section title="Reading">
        <Small style={{ marginBottom: space.sm }}>Text size</Small>
        <View style={st.segment} accessibilityRole="radiogroup">
          {TEXT_SIZES.map((t) => {
            const on = p.textSize === t;
            return (
              <Pressable key={t} testID={`settings-size-${t}`} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={`${SIZE_LABEL[t]} text`} onPress={() => setPrefs({ textSize: t })}
                style={[st.segBtn, { backgroundColor: on ? colors.ink : colors.surface, borderColor: on ? colors.ink : colors.line }]}>
                <Text maxFontSizeMultiplier={1.2} style={{ fontFamily: fonts.bold, fontSize: t === 'large' ? 18 : t === 'larger' ? 22 : 26, color: on ? colors.bg : colors.ink }}>Aa</Text>
                <Text maxFontSizeMultiplier={1.2} numberOfLines={1} adjustsFontSizeToFit style={{ fontFamily: fonts.body, fontSize: 15, color: on ? colors.bg : colors.inkSoft }}>{SIZE_LABEL[t]}</Text>
              </Pressable>
            );
          })}
        </View>
        <ToggleRow testID="settings-contrast" label="High contrast" sub="Pure black on white, with stronger lines." value={p.contrast} onChange={(v) => setPrefs({ contrast: v })} />
        <ToggleRow testID="settings-slow" label="Read aloud slowly" value={p.readSlow} onChange={(v) => setPrefs({ readSlow: v })} />
      </Section>

      <Section title="Talking">
        <Row testID="settings-language" icon="globe" label="Language" value={langName(p.lang)} onPress={() => go({ name: 'language' })} />
        <Row testID="settings-privacy" icon="lock" label="Where your words go" value="Your notes stay on this phone" onPress={() => go({ name: 'privacy' })} />
      </Section>

      <Section title="Your notes">
        <Row testID="settings-export" icon="file" label="Save all notes to a file" value={isPro ? 'Send them to email, Files or Drive' : 'Part of Pro'} onPress={exportAll} />
      </Section>

      <Section title="Help">
        <Row testID="settings-discount" icon="heart" label="Accessibility discount" value="20% off Pro if you live with a disability or on a fixed income" onPress={() => emailUs(DISCOUNT_SUBJECT, DISCOUNT_BODY)} />
        <Row icon="mail" label="Email us" value="A real person reads every message" onPress={() => emailUs('Saywell help', '')} />
        {!isPro ? <Row testID="settings-restore" icon="check" label="Restore purchases" value="Already paid on another phone?" onPress={doRestore} /> : null}
      </Section>

      <View style={st.footer}>
        <Pressable accessibilityRole="link" onPress={() => Linking.openURL(LINKS.privacy)} style={st.footLink}><Small style={{ textDecorationLine: 'underline' }}>Privacy</Small></Pressable>
        <Pressable accessibilityRole="link" onPress={() => Linking.openURL(LINKS.terms)} style={st.footLink}><Small style={{ textDecorationLine: 'underline' }}>Terms</Small></Pressable>
        <Small>Version {Constants.expoConfig?.version ?? '1.0.0'}</Small>
      </View>
    </Screen>
  );

  function Section({ title, children }: { title: string; children: React.ReactNode }) {
    return (
      <View style={{ marginTop: space.xl }}>
        <Text accessibilityRole="header" maxFontSizeMultiplier={1.3} style={{ fontFamily: fonts.bold, fontSize: type.small, color: colors.inkSoft, letterSpacing: 0.6, textTransform: 'uppercase', marginBottom: space.sm }}>{title}</Text>
        <View style={{ gap: space.sm }}>{children}</View>
      </View>
    );
  }

  function Row({ icon, label, value, onPress, testID }: { icon: IconName; label: string; value?: string; onPress: () => void; testID?: string }) {
    return (
      <Pressable testID={testID} accessibilityRole="button" accessibilityLabel={value ? `${label}. ${value}` : label} onPress={onPress}
        style={({ pressed }) => [st.row, { backgroundColor: pressed ? colors.sunken : colors.surface, borderColor: colors.line }]}>
        <View style={[st.rowIcon, { backgroundColor: colors.sunken }]}><Icon name={icon} color={colors.ink} size={24} /></View>
        <View style={{ flex: 1 }}>
          <Body style={{ fontFamily: fonts.bold }}>{label}</Body>
          {value ? <Small>{value}</Small> : null}
        </View>
        <Icon name="chevron" color={colors.inkFaint} size={24} />
      </Pressable>
    );
  }

  function ToggleRow({ label, sub, value, onChange, testID }: { label: string; sub?: string; value: boolean; onChange: (v: boolean) => void; testID?: string }) {
    return (
      <Pressable testID={testID} accessibilityRole="switch" accessibilityState={{ checked: value }} accessibilityLabel={label} onPress={() => onChange(!value)}
        style={({ pressed }) => [st.row, { backgroundColor: pressed ? colors.sunken : colors.surface, borderColor: colors.line }]}>
        <View style={{ flex: 1 }}>
          <Body style={{ fontFamily: fonts.bold }}>{label}</Body>
          {sub ? <Small>{sub}</Small> : null}
        </View>
        <Switch value={value} onValueChange={onChange} trackColor={{ true: colors.accent, false: colors.line }} thumbColor="#FFFFFF" importantForAccessibility="no-hide-descendants" accessibilityElementsHidden />
      </Pressable>
    );
  }
}

const st = StyleSheet.create({
  pro: { marginTop: space.lg, borderRadius: radius.lg, padding: space.lg, gap: 4 },
  proRow: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  segment: { flexDirection: 'row', gap: space.sm, marginBottom: space.sm },
  segBtn: { flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: 84, borderRadius: radius.md, borderWidth: 1.5, gap: 2, paddingHorizontal: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: TOUCH + 16, paddingVertical: space.sm, paddingHorizontal: space.md, borderRadius: radius.md, borderWidth: 1 },
  rowIcon: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  footer: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', gap: space.md, marginTop: space.xl },
  footLink: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 6 },
});
