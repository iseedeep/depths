import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Screen } from '@/components/Screen';
import { useDepth } from '@/context/DepthContext';
import { colors, sans, serif } from '@/lib/theme';
import { MapItem, MapItemOrigin } from '@/types';

type RoomKind = 'mine' | 'carried' | 'sources';

const roomOrigin: Record<RoomKind, MapItemOrigin> = {
  mine: 'mine',
  carried: 'encountered',
  sources: 'source',
};

const roomTitle: Record<RoomKind, string> = {
  mine: 'Mine',
  carried: 'Carried',
  sources: 'Sources',
};

function ItemRow({ item, location, onRemove }: { item: MapItem; location?: string; onRemove: () => void }) {
  return (
    <View style={styles.item}>
      <Pressable disabled={!item.sourcePathId} onPress={() => item.sourcePathId && router.push(`/path/${item.sourcePathId}`)}>
        {location ? <Text style={styles.location}>IN {location.toUpperCase()}</Text> : null}
        <Text style={styles.itemTitle}>{item.title}</Text>
        <Text style={styles.itemBody} numberOfLines={7}>{item.body}</Text>
        {item.sourceLabel ? <Text style={styles.itemSource}>{item.sourceLabel}</Text> : null}
        {item.sourcePathId ? <Text style={styles.open}>Open origin →</Text> : null}
      </Pressable>
      <Pressable onPress={onRemove} hitSlop={10}><Text style={styles.remove}>Remove</Text></Pressable>
    </View>
  );
}

export default function MapRoomScreen() {
  const { pointId, kind } = useLocalSearchParams<{ pointId: string; kind: RoomKind }>();
  const { mapPoints, mapItems, mapIdentityLabel, addMapItem, removeMapItem } = useDepth();
  const isRoot = pointId === 'root';
  const point = mapPoints.find((p) => p.id === pointId);
  const parentTitle = isRoot ? mapIdentityLabel : point?.title;
  const safeKind: RoomKind = kind === 'mine' || kind === 'carried' || kind === 'sources' ? kind : 'carried';
  const [addingThought, setAddingThought] = useState(false);
  const [thought, setThought] = useState('');

  const items = useMemo(() => {
    const origin = roomOrigin[safeKind];
    return mapItems.filter((item) => item.origin === origin && (isRoot || item.pointId === pointId));
  }, [mapItems, safeKind, isRoot, pointId]);

  const pointNames = useMemo(() => {
    const result: Record<string, string> = { root: mapIdentityLabel };
    mapPoints.forEach((p) => { result[p.id] = p.title; });
    return result;
  }, [mapPoints, mapIdentityLabel]);

  if (!parentTitle) {
    return <Screen><Pressable onPress={() => router.back()}><Text style={styles.back}>← Map</Text></Pressable><Text style={styles.title}>This room is not here.</Text></Screen>;
  }

  async function saveThought() {
    const clean = thought.trim();
    if (!clean) return;
    await addMapItem({
      id: `map-${Date.now()}`,
      pointId: pointId!,
      title: clean.length > 54 ? `${clean.slice(0, 51)}…` : clean,
      body: clean,
      origin: 'mine',
      createdAt: new Date().toISOString(),
    });
    setThought('');
    setAddingThought(false);
  }

  return (
    <Screen>
      <View style={styles.topRow}>
        <Pressable onPress={() => router.back()} hitSlop={12}><Text style={styles.back}>← {parentTitle}</Text></Pressable>
        {safeKind === 'mine' ? <Pressable onPress={() => setAddingThought((v) => !v)} hitSlop={12}><Text style={styles.add}>＋</Text></Pressable> : null}
      </View>

      <Text style={styles.eyebrow}>INSIDE {parentTitle.toUpperCase()}</Text>
      <Text style={styles.title}>{roomTitle[safeKind]}</Text>
      <Text style={styles.count}>{items.length} {items.length === 1 ? 'thing' : 'things'}</Text>

      {addingThought ? (
        <View style={styles.editor}>
          <TextInput
            value={thought}
            onChangeText={setThought}
            multiline
            autoFocus
            placeholder="Something of your own…"
            placeholderTextColor={colors.muted}
            style={styles.thoughtInput}
          />
          <View style={styles.editorActions}>
            <Pressable onPress={() => { setAddingThought(false); setThought(''); }}><Text style={styles.cancel}>Cancel</Text></Pressable>
            <Pressable disabled={!thought.trim()} onPress={saveThought}><Text style={[styles.keep, !thought.trim() && styles.disabled]}>Keep</Text></Pressable>
          </View>
        </View>
      ) : null}

      <View style={styles.list}>
        {items.length ? items.map((item) => (
          <ItemRow
            key={item.id}
            item={item}
            location={isRoot ? pointNames[item.pointId] : undefined}
            onRemove={() => removeMapItem(item.id)}
          />
        )) : (
          <Text style={styles.empty}>
            {safeKind === 'mine' ? 'Nothing of your own here yet.' : safeKind === 'carried' ? 'Nothing carried here yet.' : 'No sources here yet.'}
          </Text>
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 18 },
  back: { fontFamily: sans, fontSize: 11, color: colors.muted },
  add: { fontFamily: sans, fontSize: 24, lineHeight: 27, color: colors.text, fontWeight: '300' },
  eyebrow: { fontFamily: sans, fontSize: 9, letterSpacing: 1.2, color: colors.muted, marginTop: 30 },
  title: { fontFamily: serif, fontSize: 38, lineHeight: 44, color: colors.text, marginTop: 7 },
  count: { fontFamily: sans, fontSize: 9, color: colors.muted, marginTop: 8 },
  editor: { marginTop: 24, borderTopWidth: StyleSheet.hairlineWidth, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.line, paddingVertical: 14 },
  thoughtInput: { fontFamily: serif, fontSize: 18, lineHeight: 28, color: colors.text, minHeight: 100 },
  editorActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 20 },
  cancel: { fontFamily: sans, fontSize: 10, color: colors.muted },
  keep: { fontFamily: sans, fontSize: 10, color: colors.text },
  disabled: { opacity: 0.28 },
  list: { marginTop: 26, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.text },
  item: { paddingVertical: 20, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.line },
  location: { fontFamily: sans, fontSize: 8, letterSpacing: 1, color: colors.muted, marginBottom: 8 },
  itemTitle: { fontFamily: serif, fontSize: 20, lineHeight: 26, color: colors.text },
  itemBody: { fontFamily: serif, fontSize: 16, lineHeight: 25, color: colors.muted, marginTop: 7 },
  itemSource: { fontFamily: sans, fontSize: 9, lineHeight: 15, color: colors.muted, marginTop: 9 },
  open: { fontFamily: sans, fontSize: 9, color: colors.text, marginTop: 10 },
  remove: { fontFamily: sans, fontSize: 9, color: colors.muted, marginTop: 12 },
  empty: { fontFamily: serif, fontSize: 16, lineHeight: 25, color: colors.muted, paddingVertical: 24 },
});
