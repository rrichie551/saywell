import React from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../state/AppContext';
import { Icon, type IconName } from './Icon';
import { fonts, radius, space, TOUCH } from './theme';

// System text size still applies on top of Saywell's own size, up to a point where layouts hold.
const MAX_SCALE = 1.5;

type TxtProps = { children: React.ReactNode; style?: StyleProp<TextStyle>; testID?: string; numberOfLines?: number; selectable?: boolean; accessibilityRole?: 'header' | 'text' };

export function Hero({ children, style, testID }: TxtProps) {
  const { colors, type } = useApp();
  return <Text testID={testID} accessibilityRole="header" maxFontSizeMultiplier={1.3} style={[{ fontFamily: fonts.display, fontSize: type.hero, lineHeight: Math.round(type.hero * 1.12), color: colors.ink, letterSpacing: -0.6 }, style]}>{children}</Text>;
}

export function Title({ children, style, testID }: TxtProps) {
  const { colors, type } = useApp();
  return <Text testID={testID} accessibilityRole="header" maxFontSizeMultiplier={1.35} style={[{ fontFamily: fonts.display, fontSize: type.title, lineHeight: Math.round(type.title * 1.18), color: colors.ink, letterSpacing: -0.3 }, style]}>{children}</Text>;
}

export function Heading({ children, style, testID }: TxtProps) {
  const { colors, type } = useApp();
  return <Text testID={testID} accessibilityRole="header" maxFontSizeMultiplier={MAX_SCALE} style={[{ fontFamily: fonts.bold, fontSize: type.heading, lineHeight: Math.round(type.heading * 1.3), color: colors.ink }, style]}>{children}</Text>;
}

export function Body({ children, style, testID, numberOfLines, selectable, soft }: TxtProps & { soft?: boolean }) {
  const { colors, type } = useApp();
  return <Text testID={testID} numberOfLines={numberOfLines} selectable={selectable} maxFontSizeMultiplier={MAX_SCALE} style={[{ fontFamily: fonts.body, fontSize: type.body, lineHeight: Math.round(type.body * 1.45), color: soft ? colors.inkSoft : colors.ink }, style]}>{children}</Text>;
}

export function Small({ children, style, testID, numberOfLines }: TxtProps) {
  const { colors, type } = useApp();
  return <Text testID={testID} numberOfLines={numberOfLines} maxFontSizeMultiplier={MAX_SCALE} style={[{ fontFamily: fonts.body, fontSize: type.small, lineHeight: Math.round(type.small * 1.4), color: colors.inkSoft }, style]}>{children}</Text>;
}

type Variant = 'primary' | 'accent' | 'quiet' | 'danger';

export function Button({ label, onPress, icon, variant = 'primary', testID, disabled, busy, style, hint }: {
  label: string; onPress: () => void; icon?: IconName; variant?: Variant; testID?: string; disabled?: boolean; busy?: boolean; style?: StyleProp<ViewStyle>; hint?: string;
}) {
  const { colors, type } = useApp();
  const bg = variant === 'primary' ? colors.ink : variant === 'accent' ? colors.accent : variant === 'danger' ? colors.rec : colors.surface;
  const fg = variant === 'quiet' ? colors.ink : variant === 'primary' ? colors.bg : '#FFFFFF';
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={hint}
      accessibilityState={{ disabled: Boolean(disabled || busy) }}
      disabled={disabled || busy}
      onPress={onPress}
      style={({ pressed }) => [
        st.btn,
        { backgroundColor: bg, minHeight: Math.max(TOUCH + 8, type.label * 3.1), opacity: disabled ? 0.45 : 1, transform: [{ scale: pressed ? 0.985 : 1 }] },
        variant === 'quiet' && { borderWidth: 1.5, borderColor: colors.line },
        pressed && variant !== 'quiet' && { opacity: 0.88 },
        pressed && variant === 'quiet' && { backgroundColor: colors.sunken },
        style,
      ]}
    >
      {busy ? <ActivityIndicator color={fg} /> : (<>
        {icon ? <Icon name={icon} color={fg} size={Math.round(type.label * 1.25)} /> : null}
        <Text maxFontSizeMultiplier={1.4} style={{ fontFamily: fonts.bold, fontSize: type.label, color: fg, textAlign: 'center', flexShrink: 1 }}>{label}</Text>
      </>)}
    </Pressable>
  );
}

/** A text-only button, still with a full-size touch area. */
export function LinkButton({ label, onPress, testID, style, color, align = 'center' }: { label: string; onPress: () => void; testID?: string; style?: StyleProp<ViewStyle>; color?: string; align?: 'center' | 'left' }) {
  const { colors, type } = useApp();
  return (
    <Pressable testID={testID} accessibilityRole="button" accessibilityLabel={label} onPress={onPress} hitSlop={6}
      style={({ pressed }) => [{ minHeight: TOUCH - 8, justifyContent: 'center', alignItems: align === 'center' ? 'center' : 'flex-start', paddingHorizontal: space.xs, opacity: pressed ? 0.6 : 1 }, style]}>
      <Text maxFontSizeMultiplier={1.4} style={{ fontFamily: fonts.bold, fontSize: type.small, color: color ?? colors.accent, textDecorationLine: 'underline', textAlign: align }}>{label}</Text>
    </Pressable>
  );
}

export function IconButton({ icon, label, onPress, testID, filled }: { icon: IconName; label: string; onPress: () => void; testID?: string; filled?: boolean }) {
  const { colors } = useApp();
  return (
    <Pressable testID={testID} accessibilityRole="button" accessibilityLabel={label} onPress={onPress} hitSlop={4}
      style={({ pressed }) => [st.iconBtn, { backgroundColor: filled ? colors.surface : 'transparent', borderColor: colors.line, borderWidth: filled ? 1.5 : 0 }, pressed && { backgroundColor: colors.sunken }]}>
      <Icon name={icon} color={colors.ink} size={28} />
    </Pressable>
  );
}

/** A big square-ish action: icon above a word. Used for Copy, Share and Read aloud. */
export function Action({ icon, label, onPress, testID, active, compact }: { icon: IconName; label: string; onPress: () => void; testID?: string; active?: boolean; compact?: boolean }) {
  const { colors, type } = useApp();
  return (
    <Pressable testID={testID} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected: Boolean(active) }} onPress={onPress}
      style={({ pressed }) => [st.action, compact && { minHeight: 66, paddingVertical: 6 }, { backgroundColor: active ? colors.accentSoft : colors.surface, borderColor: active ? colors.accent : colors.line }, pressed && { backgroundColor: colors.sunken }]}>
      <Icon name={icon} color={active ? colors.accent : colors.ink} size={Math.round(type.label * (compact ? 1.2 : 1.45))} />
      <Text maxFontSizeMultiplier={1.3} numberOfLines={1} adjustsFontSizeToFit style={{ fontFamily: fonts.bold, fontSize: type.small, color: active ? colors.accent : colors.ink, marginTop: compact ? 2 : 6 }}>{label}</Text>
    </Pressable>
  );
}

export function Screen({ children, scroll = true, testID, footer, header, padTop = true }: { children: React.ReactNode; scroll?: boolean; testID?: string; footer?: React.ReactNode; header?: React.ReactNode; padTop?: boolean }) {
  const { colors } = useApp();
  const ins = useSafeAreaInsets();
  const inner = <View style={st.column}>{children}</View>;
  return (
    <View testID={testID} style={{ flex: 1, backgroundColor: colors.bg, paddingTop: padTop ? ins.top : 0 }}>
      {header ? <View style={st.columnNoGrow}>{header}</View> : null}
      {scroll ? (
        <ScrollView contentContainerStyle={{ flexGrow: 1, paddingBottom: footer ? space.lg : ins.bottom + space.xl }} keyboardShouldPersistTaps="handled">{inner}</ScrollView>
      ) : <View style={{ flex: 1 }}>{inner}</View>}
      {footer ? <View style={[st.footer, { paddingBottom: ins.bottom + space.md, borderTopColor: colors.line, backgroundColor: colors.bg }]}><View style={st.columnNoGrow}>{footer}</View></View> : null}
    </View>
  );
}

export function TopBar({ title, onBack, right, backLabel = 'Back', testID }: { title?: string; onBack?: () => void; right?: React.ReactNode; backLabel?: string; testID?: string }) {
  const { colors, type } = useApp();
  return (
    <View style={st.topBar}>
      {onBack ? (
        <Pressable testID={testID ?? 'back'} accessibilityRole="button" accessibilityLabel={backLabel} onPress={onBack} hitSlop={6}
          style={({ pressed }) => [st.backBtn, pressed && { backgroundColor: colors.sunken }]}>
          <Icon name="back" color={colors.ink} size={28} />
          <Text maxFontSizeMultiplier={1.3} style={{ fontFamily: fonts.bold, fontSize: type.label, color: colors.ink }}>{backLabel}</Text>
        </Pressable>
      ) : <View />}
      {title ? <Text accessibilityRole="header" maxFontSizeMultiplier={1.3} numberOfLines={1} style={{ flex: 1, textAlign: 'center', fontFamily: fonts.bold, fontSize: type.label, color: colors.ink }}>{title}</Text> : <View style={{ flex: 1 }} />}
      <View style={{ minWidth: TOUCH, alignItems: 'flex-end' }}>{right}</View>
    </View>
  );
}

export function Card({ children, style, testID }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; testID?: string }) {
  const { colors } = useApp();
  return <View testID={testID} style={[{ backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.line, padding: space.lg }, style]}>{children}</View>;
}

export function Toast() {
  const { toast, colors, type } = useApp();
  const ins = useSafeAreaInsets();
  if (!toast) return null;
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { justifyContent: 'flex-start', alignItems: 'center', paddingTop: ins.top + 12 }]}>
      <View testID="toast" accessibilityLiveRegion="polite" accessibilityRole="alert" style={[st.toast, { backgroundColor: colors.ink }]}>
        <Icon name="check" color={colors.bg} size={24} />
        <Text maxFontSizeMultiplier={1.3} style={{ fontFamily: fonts.bold, fontSize: type.small, color: colors.bg, flexShrink: 1 }}>{toast}</Text>
      </View>
    </View>
  );
}

export const st = StyleSheet.create({
  btn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12, borderRadius: radius.pill, paddingHorizontal: space.lg, paddingVertical: space.sm },
  iconBtn: { width: TOUCH, height: TOUCH, borderRadius: TOUCH / 2, alignItems: 'center', justifyContent: 'center' },
  action: { flex: 1, minHeight: 92, borderRadius: radius.md, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center', paddingVertical: space.sm, paddingHorizontal: 4 },
  column: { flexGrow: 1, width: '100%', maxWidth: 680, alignSelf: 'center', paddingHorizontal: space.lg },
  columnNoGrow: { width: '100%', maxWidth: 680, alignSelf: 'center', paddingHorizontal: space.lg },
  footer: { borderTopWidth: StyleSheet.hairlineWidth, paddingTop: space.md },
  topBar: { flexDirection: 'row', alignItems: 'center', minHeight: TOUCH + 8, gap: space.sm },
  backBtn: { flexDirection: 'row', alignItems: 'center', gap: 2, minHeight: TOUCH, paddingRight: 14, paddingLeft: 4, borderRadius: radius.pill, marginLeft: -8 },
  toast: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 22, paddingVertical: 14, borderRadius: radius.pill, maxWidth: 520, marginHorizontal: 20 },
});
