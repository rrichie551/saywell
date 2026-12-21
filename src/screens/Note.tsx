import React, { useEffect, useRef, useState } from 'react';
import { Alert, Platform, Share, StyleSheet, TextInput, useWindowDimensions, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { friendlyDate } from '../core';
import { readAloud, stopReading } from '../components/readAloud';
import { useApp } from '../state/AppContext';
import { Action, Body, Button, LinkButton, Small, TopBar } from '../ui/kit';
import { fonts, radius, space } from '../ui/theme';

export default function NoteScreen({ id }: { id: string }) {
  const app = useApp();
  const { colors, type, data, back } = app;
  const ins = useSafeAreaInsets();
  const compact = useWindowDimensions().height < 760;
  const note = data.notes.find((n) => n.id === id);
  const [text, setText] = useState(note?.text ?? '');
  const [reading, setReading] = useState(false);
  const dirty = useRef(false);

  // Save as you type, a moment after you stop.
  useEffect(() => {
    if (!dirty.current) return;
    const t = setTimeout(() => app.updateNote(id, text), 400);
    return () => clearTimeout(t);
  }, [text]);
  useEffect(() => () => stopReading(), []);

  if (!note) {
    return <View style={{ flex: 1, backgroundColor: colors.bg, paddingTop: ins.top, paddingHorizontal: space.lg }}><TopBar onBack={back} /><Body>This note was deleted.</Body></View>;
  }

  const done = () => { if (dirty.current) app.updateNote(id, text); back(); };

  const remove = () => {
    const go = () => { stopReading(); app.deleteNote(id); back(); app.showToast('Note deleted.'); };
    if (Platform.OS === 'web') { go(); return; }
    Alert.alert('Delete this note?', 'You can’t get it back after it’s deleted.', [
      { text: 'Keep it', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: go },
    ]);
  };

  const keepTalking = () => { if (dirty.current) app.updateNote(id, text); app.setDraft(id); app.replace({ name: 'talk' }); };

  return (
    <View testID="note" style={{ flex: 1, backgroundColor: colors.bg, paddingTop: ins.top }}>
      <View style={[st.column, { flex: 1 }]}>
        <TopBar onBack={done} backLabel="Done" testID="note-done" right={<LinkButton testID="note-delete" label="Delete" color={colors.rec} onPress={remove} />} />
        <Small style={{ fontFamily: fonts.bold, marginBottom: space.sm }}>{friendlyDate(note.createdAt, Date.now())}</Small>
        <View style={[st.paper, { backgroundColor: colors.surface, borderColor: colors.line }]}>
          <TextInput
            testID="note-text"
            value={text}
            onChangeText={(t) => { dirty.current = true; setText(t); }}
            multiline
            accessibilityLabel="Note text. Double tap to edit."
            maxFontSizeMultiplier={1.4}
            textAlignVertical="top"
            style={{ flex: 1, fontFamily: fonts.body, fontSize: type.transcript, lineHeight: Math.round(type.transcript * 1.5), color: colors.ink, padding: space.lg, minHeight: 160 }}
          />
        </View>
        {!compact ? <Small style={{ marginTop: space.sm }}>Tap the words to fix them with the keyboard.</Small> : null}
        <View style={st.actions}>
          <Action compact={compact} testID="note-copy" icon="copy" label="Copy" onPress={async () => { try { await Clipboard.setStringAsync(text.trim()); app.showToast('Copied. Now paste it anywhere.'); app.markDelivered(); } catch { app.showToast('Sorry, that didn’t copy. Please try again.'); } }} />
          <Action compact={compact} testID="note-share" icon="share" label="Share" onPress={async () => { try { const r = await Share.share({ message: text.trim() }); if (r.action !== Share.dismissedAction) app.markDelivered(); } catch { /* closed */ } }} />
          <Action compact={compact} testID="note-read" icon={reading ? 'pause' : 'speaker'} label={reading ? 'Stop' : 'Listen'} active={reading}
            onPress={() => { if (reading) { stopReading(); setReading(false); } else { setReading(true); readAloud(text, data.prefs.lang, data.prefs.readSlow, () => setReading(false)); } }} />
        </View>
        <View style={{ paddingBottom: ins.bottom + space.md, paddingTop: space.md }}>
          <Button testID="note-continue" label="Keep talking in this note" icon="mic" variant="quiet" onPress={keepTalking} />
        </View>
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  column: { width: '100%', maxWidth: 680, alignSelf: 'center', paddingHorizontal: space.lg },
  paper: { flex: 1, borderRadius: radius.lg, borderWidth: 1.5, overflow: 'hidden' },
  actions: { flexDirection: 'row', gap: space.sm, marginTop: space.md },
});
