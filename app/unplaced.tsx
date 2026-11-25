import { router } from 'expo-router';
import { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Screen } from '@/components/Screen';
import { UNPLACED_POINT_ID, useDepth } from '@/context/DepthContext';
import { colors, sans, serif } from '@/lib/theme';

export default function UnplacedScreen() {
  const { mapItems, removeMapItem } = useDepth();
  const items = useMemo(
    () => mapItems.filter((item) => item.pointId === UNPLACED_POINT_ID || item.pointId === 'root').sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [mapItems],
  );

  return (
    <Screen contentStyle={styles.screen}>
      <View style={styles.topRow}>
        <Pressable onPress={() => router.back()} hitSlop={12} style={styles.backButton}><Text style={styles.back}>‹</Text></Pressable>
        <View style={styles.titleWrap}>
          <Text style={styles.title}>Unplaced</Text>
          <Text style={styles.count}>{items.length}</Text>
        </View>
        <View style={styles.backButton} />
      </View>

      <Text style={styles.copy}>Things you wanted to keep before knowing where they belong. They can stay unresolved.</Text>

      <View style={styles.list}>
        {items.map((item) => (
          <View key={item.id} style={styles.card}>
            <Text style={styles.meta}>{item.sourceLabel || 'CARRIED'}</Text>
            <Text style={styles.itemTitle}>{item.title}</Text>
            <Text numberOfLines={4} style={styles.body}>{item.body}</Text>
            <View style={styles.actions}>
              <Pressable onPress={() => router.push({ pathname: '/place-item', params: { itemId: item.id } })} style={({ pressed }) => [styles.primaryAction, pressed && styles.pressed]}>
                <Text style={styles.primaryActionText}>Place</Text>
              </Pressable>
              {item.sourcePathId ? (
                <Pressable onPress={() => router.push(`/path/${item.sourcePathId}`)} style={({ pressed }) => [styles.iconAction, pressed && styles.pressed]}>
                  <Text style={styles.iconActionText}>Open</Text>
                </Pressable>
              ) : null}
              <Pressable onPress={() => removeMapItem(item.id)} style={({ pressed }) => [styles.iconAction, pressed && styles.pressed]}>
                <Text style={styles.removeText}>Remove</Text>
              </Pressable>
            </View>
          </View>
        ))}
        {!items.length ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>Nothing is waiting.</Text>
            <Text style={styles.empty}>Carry something without placing it and it will wait here.</Text>
          </View>
        ) : null}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: { paddingHorizontal: 14, paddingTop: 8 },
  topRow: { minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  backButton: { width: 38, height: 38, alignItems: 'center', justifyContent: 'center' },
  back: { fontFamily: sans, fontSize: 32, lineHeight: 34, color: colors.text, fontWeight: '200' },
  titleWrap: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  title: { fontFamily: serif, fontSize: 23, color: colors.text },
  count: { minWidth: 22, height: 22, borderRadius: 11, backgroundColor: colors.soft, textAlign: 'center', paddingTop: 4, fontFamily: sans, fontSize: 9, color: colors.muted },
  copy: { fontFamily: sans, fontSize: 12, lineHeight: 19, color: colors.muted, marginTop: 16, marginBottom: 18, maxWidth: 340 },
  list: { gap: 12 },
  card: { borderRadius: 22, backgroundColor: colors.soft, padding: 16 },
  meta: { fontFamily: sans, fontSize: 8.5, letterSpacing: 0.9, color: colors.tertiary, textTransform: 'uppercase' },
  itemTitle: { fontFamily: serif, fontSize: 20, lineHeight: 26, color: colors.text, marginTop: 6 },
  body: { fontFamily: sans, fontSize: 11.5, lineHeight: 18, color: colors.muted, marginTop: 6 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 15 },
  primaryAction: { minHeight: 38, borderRadius: 19, backgroundColor: colors.text, paddingHorizontal: 16, justifyContent: 'center' },
  primaryActionText: { fontFamily: sans, fontSize: 10, color: colors.inverse, fontWeight: '600' },
  iconAction: { minHeight: 38, borderRadius: 19, backgroundColor: colors.background, paddingHorizontal: 14, justifyContent: 'center' },
  iconActionText: { fontFamily: sans, fontSize: 10, color: colors.text, fontWeight: '600' },
  removeText: { fontFamily: sans, fontSize: 10, color: colors.danger, fontWeight: '600' },
  pressed: { opacity: 0.66, transform: [{ scale: 0.985 }] },
  emptyCard: { borderRadius: 22, backgroundColor: colors.soft, padding: 20, alignItems: 'center' },
  emptyTitle: { fontFamily: serif, fontSize: 20, color: colors.text },
  empty: { fontFamily: sans, fontSize: 11.5, lineHeight: 18, color: colors.muted, textAlign: 'center', marginTop: 6 },
});
