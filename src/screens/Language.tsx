import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { LANGS } from '../core';
import { useApp } from '../state/AppContext';
import { Body, Screen, Small, Title, TopBar } from '../ui/kit';
import { Icon } from '../ui/Icon';
import { radius, space, TOUCH } from '../ui/theme';

export default function Language() {
  const { colors, data, back, setPrefs } = useApp();
  return (
    <Screen testID="language">
      <TopBar onBack={back} />
      <Title style={{ marginTop: space.xs }}>Which language do you speak?</Title>
      <Small style={{ marginTop: space.sm, marginBottom: space.lg }}>Saywell writes down words in the language you pick. Read aloud uses it too.</Small>
      <View style={{ gap: space.sm }} accessibilityRole="radiogroup">
        {LANGS.map((l) => {
          const on = data.prefs.lang === l.tag;
          return (
            <Pressable key={l.tag} testID={`lang-${l.tag}`} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={l.name}
              onPress={() => { setPrefs({ lang: l.tag }); back(); }}
              style={({ pressed }) => [st.row, { borderColor: on ? colors.accent : colors.line, borderWidth: on ? 2.5 : 1, backgroundColor: on ? colors.accentSoft : pressed ? colors.sunken : colors.surface }]}>
              <Body style={{ flex: 1 }}>{l.name}</Body>
              {on ? <Icon name="check" color={colors.accent} size={26} stroke={2.6} /> : null}
            </Pressable>
          );
        })}
      </View>
    </Screen>
  );
}

const st = StyleSheet.create({ row: { flexDirection: 'row', alignItems: 'center', minHeight: TOUCH + 8, paddingHorizontal: space.lg, borderRadius: radius.md } });
