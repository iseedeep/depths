import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Screen } from '@/components/Screen';
import { useDepth } from '@/context/DepthContext';
import { colors, sans, serif } from '@/lib/theme';
import { MapItem } from '@/types';

function originLabel(item: MapItem) {
  if (item.origin === 'mine') return 'MINE';
  if (item.origin === 'source') return 'SOURCE';
  return 'CARRIED';
}

export default function MapShelfScreen() {
  const { pointId } = useLocalSearchParams<{ pointId: string }>();
  const { mapPoints, mapItems, mapIdentityLabel, addMapItem, removeMapItem } = useDepth();
  const point = pointId === 'root' ? null : mapPoints.find((candidate) => candidate.id === pointId);
  const title = pointId === 'root' ? mapIdentityLabel : point?.title;
  const [adding, setAdding] = useState(false);
  const [thought, setThought] = useState('');

  const items = useMemo(
    () => mapItems.filter((item) => item.pointId === pointId).sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [mapItems, pointId],
  );

  if (!title) {
    return <Screen><Pressable onPress={() => router.back()}><Text style={styles.back}>← Back</Text></Pressable><Text style={styles.title}>This shelf is not here.</Text></Screen>;
  }

  async function keepThought() {
    const clean = thought.trim();
    if (!clean) return;
    await addMapItem({
      id: `map-${Date.now()}`,
      pointId: pointId!,
      title: clean.length > 52 ? `${clean.slice(0, 49)}…` : clean,
      body: clean,
      origin: 'mine',
      createdAt: new Date().toISOString(),
    });
    setThought('');
    setAdding(false);
  }

  return (
    <Screen>
      <View style={styles.topRow}>
        <Pressable onPress={() => router.back()} hitSlop={12}><Text style={styles.back}>← {title}</Text></Pressable>
        <Pressable onPress={() => setAdding((value) => !value)} hitSlop={12}><Text style={styles.add}>＋</Text></Pressable>
      </View>
      <Text style={styles.eyebrow}>SHELF</Text>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.copy}>What you chose to keep here. Nothing enters this shelf by itself.</Text>

      {adding ? (
        <View style={styles.editor}>
          <TextInput
            value={thought}
            onChangeText={setThought}
            autoFocus
            multiline
            placeholder="A thought of your own…"
            placeholderTextColor={colors.muted}
            style={styles.input}
          />
          <View style={styles.actions}>
            <Pressable onPress={() => { setAdding(false); setThought(''); }}><Text style={styles.cancel}>Cancel</Text></Pressable>
            <Pressable disabled={!thought.trim()} onPress={keepThought}><Text style={[styles.keep, !thought.trim() && styles.disabled]}>Keep</Text></Pressable>
          </View>
        </View>
      ) : null}

      <View style={styles.list}>
        {items.map((item) => (
          <View key={item.id} style={styles.item}>
            <Pressable disabled={!item.sourcePathId} onPress={() => item.sourcePathId && router.push(`/path/${item.sourcePathId}`)}>
              <Text style={styles.origin}>{originLabel(item)}</Text>
              <Text style={styles.itemTitle}>{item.title}</Text>
              <Text numberOfLines={5} style={styles.body}>{item.body}</Text>
              {item.sourceLabel ? <Text style={styles.source}>{item.sourceLabel}</Text> : null}
              {item.sourcePathId ? <Text style={styles.open}>Open where this came from →</Text> : null}
            </Pressable>
            <Pressable onPress={() => removeMapItem(item.id)} hitSlop={10}><Text style={styles.remove}>Remove</Text></Pressable>
          </View>
        ))}
        {!items.length ? <Text style={styles.empty}>The shelf is empty.</Text> : null}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  back: { fontFamily: sans, fontSize: 11, color: colors.muted },
  add: { fontFamily: sans, fontSize: 24, lineHeight: 27, color: colors.text, fontWeight: '300' },
  eyebrow: { fontFamily: sans, fontSize: 8, letterSpacing: 1.3, color: colors.muted, marginTop: 28 },
  title: { fontFamily: serif, fontSize: 36, lineHeight: 42, color: colors.text, marginTop: 7 },
  copy: { fontFamily: serif, fontSize: 14, lineHeight: 22, color: colors.muted, marginTop: 8, maxWidth: 330 },
  editor: { marginTop: 22, borderTopWidth: StyleSheet.hairlineWidth, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.line, paddingVertical: 12 },
  input: { fontFamily: serif, fontSize: 17, lineHeight: 26, color: colors.text, minHeight: 90 },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 20 },
  cancel: { fontFamily: sans, fontSize: 9, color: colors.muted },
  keep: { fontFamily: sans, fontSize: 9, color: colors.text },
  disabled: { opacity: 0.28 },
  list: { marginTop: 24, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.text },
  item: { paddingVertical: 18, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.line },
  origin: { fontFamily: sans, fontSize: 8, letterSpacing: 1.1, color: colors.muted },
  itemTitle: { fontFamily: serif, fontSize: 20, lineHeight: 26, color: colors.text, marginTop: 7 },
  body: { fontFamily: serif, fontSize: 15, lineHeight: 24, color: colors.muted, marginTop: 7 },
  source: { fontFamily: sans, fontSize: 8.5, lineHeight: 14, color: colors.muted, marginTop: 8 },
  open: { fontFamily: sans, fontSize: 9, color: colors.text, marginTop: 9 },
  remove: { fontFamily: sans, fontSize: 8.5, color: colors.muted, marginTop: 11 },
  empty: { fontFamily: serif, fontSize: 16, color: colors.muted, paddingVertical: 24 },
});
