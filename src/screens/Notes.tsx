import React, { useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { friendlyDate, searchNotes, sortNotes } from '../core';
import { useApp } from '../state/AppContext';
import { Body, Button, Small, Title, TopBar } from '../ui/kit';
import { Icon } from '../ui/Icon';
import { fonts, radius, space, TOUCH } from '../ui/theme';

export default function Notes() {
  const { colors, type, data, isPro, back, go, setDraft } = useApp();
  const ins = useSafeAreaInsets();
  const [q, setQ] = useState('');
  const notes = useMemo(() => {
    const filled = data.notes.filter((n) => n.text.trim());
    return isPro && q ? searchNotes(filled, q) : sortNotes(filled);
  }, [data.notes, q, isPro]);
  const now = Date.now();

  const newNote = () => { setDraft(undefined); back(); };

  return (
    <View testID="notes" style={{ flex: 1, backgroundColor: colors.bg, paddingTop: ins.top }}>
      <View style={st.column}>
        <TopBar onBack={back} />
        <Title style={{ marginTop: space.xs }}>My notes</Title>
        {data.notes.some((n) => n.text.trim()) ? (
          isPro ? (
            <View style={[st.search, { borderColor: colors.line, backgroundColor: colors.surface }]}>
              <Icon name="search" color={colors.inkSoft} size={24} />
              <TextInput testID="search" value={q} onChangeText={setQ} placeholder="Search your notes" placeholderTextColor={colors.inkFaint}
                accessibilityLabel="Search your notes" returnKeyType="search" maxFontSizeMultiplier={1.3}
                style={{ flex: 1, fontFamily: fonts.body, fontSize: type.body, color: colors.ink, minHeight: TOUCH }} />
            </View>
          ) : (
            <Pressable testID="search-locked" accessibilityRole="button" accessibilityLabel="Search your notes. Part of Saywell Pro." onPress={() => go({ name: 'paywall', source: 'search' })}
              style={({ pressed }) => [st.search, { borderColor: colors.line, backgroundColor: pressed ? colors.sunken : colors.surface }]}>
              <Icon name="search" color={colors.inkSoft} size={24} />
              <Text maxFontSizeMultiplier={1.3} style={{ flex: 1, fontFamily: fonts.body, fontSize: type.body, color: colors.inkFaint }}>Search your notes</Text>
              <View style={[st.proTag, { backgroundColor: colors.accentSoft }]}><Text maxFontSizeMultiplier={1.2} style={{ fontFamily: fonts.bold, fontSize: 14, color: colors.accent }}>PRO</Text></View>
            </Pressable>
          )
        ) : null}
      </View>
      <FlatList
        testID="notes-list"
        data={notes}
        keyExtractor={(n) => n.id}
        contentContainerStyle={[st.column, { paddingBottom: ins.bottom + 120, gap: space.sm, paddingTop: space.md }]}
        ListEmptyComponent={
          <View testID="notes-empty" style={{ paddingTop: space.xl, gap: space.md }}>
            <Body soft>{q ? 'No notes have those words.' : 'Nothing here yet. Your notes are saved here as soon as you talk.'}</Body>
            {!q ? <Button label="Make my first note" icon="mic" onPress={newNote} /> : null}
          </View>
        }
        renderItem={({ item }) => (
          <Pressable testID="note-row" accessibilityRole="button" accessibilityLabel={`Note from ${friendlyDate(item.updatedAt, now)}. ${item.text.slice(0, 120)}`} onPress={() => go({ name: 'note', id: item.id })}
            style={({ pressed }) => [st.row, { backgroundColor: pressed ? colors.sunken : colors.surface, borderColor: colors.line }]}>
            <View style={{ flex: 1 }}>
              <Small style={{ fontFamily: fonts.bold }}>{friendlyDate(item.updatedAt, now)}</Small>
              <Text numberOfLines={3} maxFontSizeMultiplier={1.4} style={{ fontFamily: fonts.body, fontSize: type.body, lineHeight: Math.round(type.body * 1.4), color: colors.ink, marginTop: 4 }}>{item.text.trim()}</Text>
            </View>
            <Icon name="chevron" color={colors.inkFaint} size={24} />
          </Pressable>
        )}
      />
      {notes.length ? (
        <View style={[st.fabWrap, { bottom: ins.bottom + space.lg }]} pointerEvents="box-none">
          <Pressable testID="notes-new" accessibilityRole="button" accessibilityLabel="New note" onPress={newNote}
            style={({ pressed }) => [st.fab, { backgroundColor: colors.ink, opacity: pressed ? 0.9 : 1 }]}>
            <Icon name="mic" color={colors.bg} size={26} />
            <Text maxFontSizeMultiplier={1.3} style={{ fontFamily: fonts.bold, fontSize: type.label, color: colors.bg }}>New note</Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

const st = StyleSheet.create({
  column: { width: '100%', maxWidth: 680, alignSelf: 'center', paddingHorizontal: space.lg },
  search: { flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1.5, borderRadius: radius.pill, paddingHorizontal: space.md, marginTop: space.md, minHeight: TOUCH + 4 },
  proTag: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm, padding: space.md, paddingHorizontal: space.lg, borderRadius: radius.lg, borderWidth: 1 },
  fabWrap: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  fab: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 28, minHeight: TOUCH + 8, borderRadius: radius.pill, shadowColor: '#3A2A18', shadowOpacity: 0.2, shadowRadius: 14, shadowOffset: { width: 0, height: 8 }, elevation: 5 },
});
