import React, { useEffect, useRef } from 'react';
import { AccessibilityInfo, Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
import { useApp } from '../state/AppContext';
import { Icon } from '../ui/Icon';
import { fonts } from '../ui/theme';

type Props = { listening: boolean; level: number; onPress: () => void; size: number; label: string; hint?: string; disabled?: boolean; /** Space around the button for the listening rings, as a multiple of its size. */ room?: number };

/**
 * The one big button. Ink circle when idle; clay with a soft ring that swells with your voice while
 * listening, so it's obvious the phone hears you. Motion is slow and stops if Reduce Motion is on.
 */
export function MicButton({ listening, level, onPress, size, label, hint, disabled, room = 1.55 }: Props) {
  const { colors, type } = useApp();
  const swell = useRef(new Animated.Value(0)).current;
  const breathe = useRef(new Animated.Value(0)).current;
  const reduce = useRef(false);

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then((v) => { reduce.current = v; }).catch(() => {});
  }, []);

  useEffect(() => {
    if (!listening || reduce.current) { breathe.stopAnimation(); breathe.setValue(0); return; }
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(breathe, { toValue: 1, duration: 1400, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      Animated.timing(breathe, { toValue: 0, duration: 1400, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [listening]);

  useEffect(() => {
    if (reduce.current) return;
    Animated.spring(swell, { toValue: listening ? level : 0, speed: 18, bounciness: 2, useNativeDriver: true }).start();
  }, [level, listening]);

  const ringScale = Animated.add(1.08, Animated.add(Animated.multiply(swell, 0.32), Animated.multiply(breathe, 0.06)));
  const outerScale = Animated.add(1.18, Animated.add(Animated.multiply(swell, (room - 1.2) * 1.2), Animated.multiply(breathe, 0.08)));

  return (
    <View style={{ alignItems: 'center' }}>
      <View style={{ width: size * room, height: size * room, alignItems: 'center', justifyContent: 'center' }}>
        {listening ? (<>
          <Animated.View pointerEvents="none" style={[st.ring, { width: size, height: size, borderRadius: size / 2, backgroundColor: colors.recSoft, opacity: 0.55, transform: [{ scale: outerScale }] }]} />
          <Animated.View pointerEvents="none" style={[st.ring, { width: size, height: size, borderRadius: size / 2, backgroundColor: colors.recSoft, transform: [{ scale: ringScale }] }]} />
        </>) : (
          <View pointerEvents="none" style={[st.ring, { width: size * 1.14, height: size * 1.14, borderRadius: size, borderWidth: 1.5, borderColor: colors.line }]} />
        )}
        <Pressable
          testID="mic"
          accessibilityRole="button"
          accessibilityLabel={label}
          accessibilityHint={hint}
          accessibilityState={{ disabled: Boolean(disabled) }}
          disabled={disabled}
          onPress={onPress}
          style={({ pressed }) => [{
            width: size, height: size, borderRadius: size / 2,
            backgroundColor: listening ? colors.rec : colors.mic,
            alignItems: 'center', justifyContent: 'center',
            transform: [{ scale: pressed ? 0.96 : 1 }],
            shadowColor: '#3A2A18', shadowOpacity: 0.18, shadowRadius: 18, shadowOffset: { width: 0, height: 10 }, elevation: 6,
          }]}
        >
          <Icon name={listening ? 'stop' : 'mic'} color={listening ? colors.onRec : colors.onMic} size={Math.round(size * (listening ? 0.36 : 0.42))} stroke={2.1} />
        </Pressable>
      </View>
      <Text testID="mic-label" maxFontSizeMultiplier={1.3} style={{ fontFamily: fonts.bold, fontSize: type.heading, color: colors.ink, marginTop: -size * (room - 1) * 0.22, textAlign: 'center' }}>{label}</Text>
    </View>
  );
}

const st = StyleSheet.create({ ring: { position: 'absolute' } });
