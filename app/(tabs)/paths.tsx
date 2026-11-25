import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Screen } from '@/components/Screen';
import { TapScale } from '@/components/TapScale';
import { useDepth } from '@/context/DepthContext';
import { seedComments } from '@/lib/comments';
import { getAllPathText, seedPaths } from '@/lib/paths';
import { colors, sans, serif } from '@/lib/theme';
import { PathShelf } from '@/types';

type Filter = 'all' | PathShelf;
const filters: { id: Filter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'table', label: 'Table' },
  { id: 'study', label: 'Study' },
];

export default function PathsScreen() {
  const { createdPaths, comments } = useDepth();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const paths = useMemo(() => [...createdPaths, ...seedPaths], [createdPaths]);
  const allComments = useMemo(() => [...seedComments, ...comments], [comments]);
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const words = q.split(/\s+/).filter(Boolean);
    return paths.filter((path) => {
      const shelf = path.shelf ?? 'table';
      if (filter !== 'all' && shelf !== filter) return false;
      if (!words.length) return true;
      return words.every((word) => getAllPathText(path).includes(word));
    });
  }, [paths, query, filter]);

  return (
    <Screen contentStyle={styles.screen}>
      <View style={styles.topbar}>
        <View>
          <Text style={styles.title}>Paths</Text>
          <Text style={styles.subtitle}>Things people left for others to encounter.</Text>
        </View>
        <Pressable onPress={() => router.push('/create-path')} hitSlop={12} style={styles.writeButton}><Text style={styles.write}>＋</Text></Pressable>
      </View>

      <View style={styles.searchWrap}>
        <Text style={styles.searchIcon}>⌕</Text>
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search people, poems, ideas, research"
          placeholderTextColor={colors.tertiary}
          style={styles.search}
        />
        {query ? <Pressable onPress={() => setQuery('')} hitSlop={8} style={styles.clearButton}><Text style={styles.clear}>×</Text></Pressable> : null}
      </View>

      <View style={styles.filters}>
        {filters.map((item) => (
          <Pressable key={item.id} onPress={() => setFilter(item.id)} style={[styles.filterButton, filter === item.id && styles.filterActive]}>
            <Text style={[styles.filterText, filter === item.id && styles.filterTextActive]}>{item.label}</Text>
          </Pressable>
        ))}
      </View>

      <Text style={styles.contextText}>{query ? `${filtered.length} results` : filter === 'table' ? 'Poems · fragments · experience' : filter === 'study' ? 'Essays · research · sources' : 'Recent work'}</Text>

      <View style={styles.list}>
        {filtered.map((path) => {
          const sourceCount = path.blocks.filter((b) => b.kind === 'research' || b.kind === 'quote').length;
          const voiceCount = allComments.filter((comment) => comment.pathId === path.id && !comment.parentId).length;
          const firstImage = path.coverImageUri || path.blocks.find((b) => b.kind === 'image' && b.imageUri)?.imageUri;
          const excerpt = path.intro || path.blocks.find((b) => b.body)?.body || '';
          return (
            <TapScale key={path.id} style={styles.pathCard} onPress={() => router.push(`/path/${path.id}`)}>
              <View style={styles.metaRow}>
                <Pressable
                  onPress={(event) => {
                    event.stopPropagation();
                    if (path.creator !== 'You') router.push({ pathname: '/creator/[name]', params: { name: path.creator } });
                  }}
                >
                  <Text style={styles.creator}>{path.creator}</Text>
                </Pressable>
                <View style={styles.metaPill}><Text style={styles.meta}>{(path.shelf ?? 'table').toUpperCase()}{sourceCount ? ` · ${sourceCount} ${sourceCount === 1 ? 'SOURCE' : 'SOURCES'}` : ''}</Text></View>
              </View>

              {firstImage ? <Image source={{ uri: firstImage }} style={styles.image} resizeMode="cover" /> : null}

              <Text style={styles.pathTitle}>{path.title}</Text>
              {excerpt ? <Text style={styles.intro} numberOfLines={3}>{excerpt}</Text> : null}

              <View style={styles.footer}>
                <View style={styles.metric}><Text style={styles.metricIcon}>◌</Text><Text style={styles.footerText}>{voiceCount}</Text></View>
                <View style={styles.metric}><Text style={styles.metricIcon}>◇</Text><Text style={styles.footerText}>Carry</Text></View>
                <Text style={styles.openArrow}>›</Text>
              </View>
            </TapScale>
          );
        })}
      </View>

      {filtered.length === 0 ? (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyTitle}>Nothing exact.</Text>
          <Text style={styles.empty}>Try fewer words or another shelf.</Text>
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: { paddingHorizontal: 14, paddingTop: 4 },
  topbar: { minHeight: 64, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  title: { fontFamily: serif, fontSize: 29, color: colors.text },
  subtitle: { fontFamily: sans, fontSize: 10.5, color: colors.muted, marginTop: 2 },
  writeButton: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.text, alignItems: 'center', justifyContent: 'center' },
  write: { fontFamily: sans, fontSize: 24, lineHeight: 26, color: colors.inverse, fontWeight: '300' },
  searchWrap: { minHeight: 46, borderRadius: 23, backgroundColor: colors.soft, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, gap: 8, marginTop: 8 },
  searchIcon: { fontFamily: sans, fontSize: 15, color: colors.muted },
  search: { flex: 1, fontFamily: sans, fontSize: 12.5, color: colors.text, paddingVertical: 9 },
  clearButton: { width: 28, height: 28, borderRadius: 14, backgroundColor: colors.background, alignItems: 'center', justifyContent: 'center' },
  clear: { fontFamily: sans, fontSize: 17, color: colors.muted, marginTop: -1 },
  filters: { marginTop: 11, flexDirection: 'row', alignSelf: 'flex-start', backgroundColor: colors.soft, borderRadius: 18, padding: 3 },
  filterButton: { minHeight: 32, minWidth: 68, borderRadius: 16, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 11 },
  filterActive: { backgroundColor: colors.background, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 4, shadowOffset: { width: 0, height: 2 }, elevation: 1 },
  filterText: { fontFamily: sans, fontSize: 10.5, color: colors.muted },
  filterTextActive: { color: colors.text, fontWeight: '600' },
  contextText: { fontFamily: sans, fontSize: 9.5, color: colors.tertiary, marginTop: 13, marginBottom: 9 },
  list: { gap: 12 },
  pathCard: { borderRadius: 22, backgroundColor: colors.soft, padding: 15 },
  metaRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 },
  creator: { fontFamily: sans, fontSize: 11.5, color: colors.text, fontWeight: '600' },
  metaPill: { minHeight: 24, borderRadius: 12, backgroundColor: colors.background, paddingHorizontal: 9, justifyContent: 'center' },
  meta: { fontFamily: sans, fontSize: 7.8, color: colors.muted, letterSpacing: 0.4 },
  image: { width: '100%', height: 178, borderRadius: 16, backgroundColor: colors.softStrong, marginTop: 12 },
  pathTitle: { fontFamily: serif, fontSize: 21, lineHeight: 27, color: colors.text, marginTop: 12 },
  intro: { fontFamily: sans, fontSize: 11.5, lineHeight: 18, color: colors.muted, marginTop: 6 },
  footer: { marginTop: 13, flexDirection: 'row', alignItems: 'center', gap: 8 },
  metric: { minHeight: 32, borderRadius: 16, backgroundColor: colors.background, paddingHorizontal: 10, flexDirection: 'row', alignItems: 'center', gap: 5 },
  metricIcon: { fontFamily: sans, fontSize: 10, color: colors.text },
  footerText: { fontFamily: sans, fontSize: 9, color: colors.text, fontWeight: '600' },
  openArrow: { marginLeft: 'auto', fontFamily: sans, fontSize: 22, color: colors.tertiary, fontWeight: '300' },
  emptyCard: { borderRadius: 22, backgroundColor: colors.soft, padding: 22, alignItems: 'center', marginTop: 8 },
  emptyTitle: { fontFamily: serif, fontSize: 20, color: colors.text },
  empty: { fontFamily: sans, fontSize: 11.5, color: colors.muted, marginTop: 5 },
});
