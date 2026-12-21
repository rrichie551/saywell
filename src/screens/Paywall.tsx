import React, { useEffect, useState } from 'react';
import { Linking, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { ctaLabel, FREE_NOTES_PER_DAY, perMonth, priceLine, termsLine, yearlySaving, type Plan } from '../core';
import { LINKS } from '../config/links';
import { DISCOUNT_BODY, DISCOUNT_SUBJECT, emailUs } from '../platform/mail';
import { FALLBACK_PLANS, getPlans, purchase, redeemCode, restore } from '../purchases';
import { useApp, type PaywallSource } from '../state/AppContext';
import { Body, Button, LinkButton, Screen, Small, Title } from '../ui/kit';
import { Icon } from '../ui/Icon';
import { fonts, radius, space, TOUCH } from '../ui/theme';

const COPY: Record<PaywallSource, { title: string; sub: string }> = {
  limit: { title: `That's today's ${FREE_NOTES_PER_DAY} free notes.`, sub: 'More free notes arrive tomorrow. Or keep talking right now with Pro.' },
  length: { title: 'Keep talking as long as you like.', sub: 'With Pro, one note can run for 30 minutes.' },
  search: { title: 'Find any note in a second.', sub: 'Search every note you have ever made with Pro.' },
  export: { title: 'Keep a copy of every note.', sub: 'Pro saves all your notes to one file you can email or keep.' },
  nudge: { title: 'Say as much as you like.', sub: 'Pro takes away the daily limit, so Saywell is there whenever you need it.' },
  settings: { title: 'Say as much as you like.', sub: 'Pro takes away the daily limit, so Saywell is there whenever you need it.' },
  home: { title: 'Say as much as you like.', sub: 'Pro takes away the daily limit, so Saywell is there whenever you need it.' },
  demo: { title: 'Say as much as you like.', sub: 'Pro takes away the daily limit, so Saywell is there whenever you need it.' },
};

const BENEFITS = [
  'Unlimited notes, every day',
  'Notes up to 30 minutes long',
  'Search all your notes',
  'Save every note to one file',
];

export default function Paywall({ source }: { source: PaywallSource }) {
  const app = useApp();
  const { colors, type, back } = app;
  const [plans, setPlans] = useState<Plan[]>(FALLBACK_PLANS);
  const [pick, setPick] = useState<Plan['kind']>('annual');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    getPlans().then((p) => { if (alive) { setPlans(p); if (!p.some((x) => x.kind === 'annual')) setPick(p[0]?.kind ?? 'annual'); } });
    return () => { alive = false; };
  }, []);

  const plan = plans.find((p) => p.kind === pick) ?? plans[0]!;
  const saving = yearlySaving(plans);
  const copy = COPY[source];

  async function buy() {
    setBusy(true);
    setMsg(null);
    const r = await purchase(plan);
    setBusy(false);
    if (r === 'purchased') { app.showToast('Pro is on. Thank you!'); back(); }
    else if (r === 'unavailable') setMsg('Purchases aren’t available in this version of the app yet.');
    else if (r === 'error') setMsg('That didn’t go through, and you weren’t charged. Please try again.');
  }

  async function doRestore() {
    setBusy(true);
    const ok = await restore();
    setBusy(false);
    if (ok) { app.showToast('Welcome back. Pro is on.'); back(); }
    else setMsg('No earlier purchase was found for this account.');
  }

  const footer = (
    <>
      <Button testID="paywall-buy" label={ctaLabel(plan)} variant="accent" onPress={buy} busy={busy} />
      <Small testID="paywall-terms" style={{ textAlign: 'center', marginTop: space.sm }}>{termsLine(plan, Date.now())}</Small>
    </>
  );

  const closeBar = (
    <View style={st.top}>
      <Pressable testID="paywall-close" accessibilityRole="button" accessibilityLabel="Not now. Close." onPress={back} hitSlop={8}
        style={({ pressed }) => [st.close, { borderColor: colors.line, backgroundColor: pressed ? colors.sunken : colors.surface }]}>
        <Icon name="close" color={colors.ink} size={22} />
        <Text maxFontSizeMultiplier={1.3} style={{ fontFamily: fonts.bold, fontSize: type.small, color: colors.ink }}>Not now</Text>
      </Pressable>
    </View>
  );

  return (
    <Screen testID="paywall" footer={footer} header={closeBar}>
      <Text maxFontSizeMultiplier={1.2} style={{ fontFamily: fonts.bold, fontSize: 15, letterSpacing: 1.2, color: colors.accent, marginTop: space.xs }}>SAYWELL PRO</Text>
      <Title testID="paywall-title" style={{ marginTop: space.xs }}>{copy.title}</Title>
      <Small style={{ marginTop: space.xs, color: colors.inkSoft }}>{copy.sub}</Small>

      <View style={{ gap: 8, marginTop: space.md }}>
        {BENEFITS.map((b) => (
          <View key={b} style={st.benefit}>
            <View style={[st.check, { backgroundColor: colors.accent }]}><Icon name="check" color="#fff" size={16} stroke={2.8} /></View>
            <Text maxFontSizeMultiplier={1.4} style={{ flex: 1, fontFamily: fonts.body, fontSize: type.label, lineHeight: Math.round(type.label * 1.35), color: colors.ink }}>{b}</Text>
          </View>
        ))}
      </View>

      <View style={{ gap: space.sm, marginTop: space.lg }} accessibilityRole="radiogroup">
        {plans.map((p) => {
          const on = p.kind === pick;
          const badge = p.kind === 'annual' ? (saving ? `Save ${saving}%` : 'Best value') : p.kind === 'lifetime' ? 'Pay once' : null;
          const sub = p.kind === 'annual'
            ? [p.trialDays ? `First ${p.trialDays === 7 ? 'week' : `${p.trialDays} days`} free` : null, perMonth(p) ? `works out to ${perMonth(p)} a month` : null].filter(Boolean).join(', ')
            : p.kind === 'lifetime' ? 'No subscription, ever' : 'Cancel anytime';
          const name = p.kind === 'annual' ? 'Yearly' : p.kind === 'lifetime' ? 'Lifetime' : 'Monthly';
          return (
            <Pressable key={p.kind} testID={`plan-${p.kind}`} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={`${name}. ${priceLine(p)}. ${sub}`}
              onPress={() => setPick(p.kind)}
              style={({ pressed }) => [st.plan, { borderColor: on ? colors.accent : colors.line, borderWidth: on ? 2.5 : 1.5, backgroundColor: on ? colors.accentSoft : pressed ? colors.sunken : colors.surface }]}>
              <View style={[st.radio, { borderColor: on ? colors.accent : colors.inkFaint, backgroundColor: on ? colors.accent : 'transparent' }]}>
                {on ? <Icon name="check" color="#fff" size={18} stroke={2.8} /> : null}
              </View>
              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                  <Text maxFontSizeMultiplier={1.3} style={{ fontFamily: fonts.bold, fontSize: type.label, color: colors.ink }}>{name}</Text>
                  {badge ? <View style={[st.badge, { backgroundColor: p.kind === 'annual' ? colors.accent : colors.ink }]}><Text maxFontSizeMultiplier={1.2} style={{ fontFamily: fonts.bold, fontSize: 14, color: '#fff' }}>{badge}</Text></View> : null}
                </View>
                <Small style={{ marginTop: 2 }}>{sub}</Small>
              </View>
              <Text maxFontSizeMultiplier={1.3} style={{ fontFamily: fonts.bold, fontSize: type.label, color: colors.ink, textAlign: 'right' }}>
                {p.price}{'\n'}<Text style={{ fontFamily: fonts.body, fontSize: type.small - 2, color: colors.inkSoft }}>{p.kind === 'annual' ? 'a year' : p.kind === 'monthly' ? 'a month' : 'once'}</Text>
              </Text>
            </Pressable>
          );
        })}
      </View>

      <Small style={{ marginTop: space.sm }}>Copying, sharing, reading aloud and every accessibility setting are always free.</Small>

      {msg ? <Body testID="paywall-msg" style={{ color: colors.rec, marginTop: space.md }}>{msg}</Body> : null}

      <Pressable testID="paywall-discount" accessibilityRole="button" onPress={() => emailUs(DISCOUNT_SUBJECT, DISCOUNT_BODY)}
        accessibilityLabel="Living with a disability or on a fixed income? Ask us for 20 percent off."
        style={({ pressed }) => [st.discount, { backgroundColor: pressed ? colors.sunken : colors.surface, borderColor: colors.line }]}>
        <Icon name="heart" color={colors.rec} size={26} />
        <View style={{ flex: 1 }}>
          <Body style={{ fontFamily: fonts.bold }}>Living with a disability, or on a fixed income?</Body>
          <Small>Email us and we'll send you 20% off. No proof needed.</Small>
        </View>
        <Icon name="chevron" color={colors.inkFaint} size={22} />
      </Pressable>

      <View style={st.links}>
        <LinkButton testID="paywall-restore" label="Restore purchases" onPress={doRestore} color={colors.inkSoft} />
        <LinkButton testID="paywall-code" label={Platform.OS === 'android' ? 'Redeem a code' : 'I have a code'} onPress={() => redeemCode()} color={colors.inkSoft} />
        <LinkButton label="Terms" onPress={() => Linking.openURL(LINKS.terms)} color={colors.inkSoft} />
        <LinkButton label="Privacy" onPress={() => Linking.openURL(LINKS.privacy)} color={colors.inkSoft} />
      </View>
    </Screen>
  );
}

const st = StyleSheet.create({
  top: { flexDirection: 'row', justifyContent: 'flex-end', paddingTop: space.sm, paddingBottom: space.xs },
  close: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: TOUCH - 4, paddingHorizontal: 16, borderRadius: radius.pill, borderWidth: 1.5 },
  benefit: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  check: { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  plan: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.md, borderRadius: radius.lg, minHeight: 84 },
  radio: { width: 28, height: 28, borderRadius: 14, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  badge: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: radius.pill },
  discount: { flexDirection: 'row', alignItems: 'center', gap: space.md, marginTop: space.lg, padding: space.md, borderRadius: radius.md, borderWidth: 1 },
  links: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: space.md, marginTop: space.md },
});
