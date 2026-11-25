import { router, useLocalSearchParams } from 'expo-router';
import { useMemo } from 'react';
import { Alert, Image, Pressable, SafeAreaView, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { useDepth } from '@/context/DepthContext';
import { seedComments } from '@/lib/comments';
import { creatorByName } from '@/lib/creators';
import { seedPaths } from '@/lib/paths';
import { colors, sans, serif } from '@/lib/theme';
import { PathBlock } from '@/types';

function blockLabel(block: PathBlock) {
  if (block.kind === 'research') return 'SOURCE';
  if (block.kind === 'quote') return 'QUOTATION';
  if (block.kind === 'experience') return 'EXPERIENCE';
  if (block.kind === 'fragment') return 'FRAGMENT';
  return null;
}

function initials(name: string) {
  return name.split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase()).join('');
}

export default function PathReaderScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { createdPaths, comments, isFollowingCreator, toggleFollowCreator, removePath } = useDepth();
  const path = [...createdPaths, ...seedPaths].find((item) => item.id === id);
  const commentCount = useMemo(() => [...seedComments, ...comments].filter((item) => item.pathId === id && !item.parentId).length, [comments, id]);

  if (!path) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.missingWrap}>
          <Pressable onPress={() => router.back()}><Text style={styles.back}>‹</Text></Pressable>
          <Text style={styles.missing}>This Path is not here.</Text>
        </View>
      </SafeAreaView>
    );
  }

  const profile = creatorByName(path.creator);
  const isOwnPath = createdPaths.some((item) => item.id === path.id) || path.creator === 'You';
  const following = !isOwnPath && isFollowingCreator(path.creator);

  async function sharePath() {
    if (!path) return;
    await Share.share({ message: `${path.title} — ${path.creator}\n\n${path.intro ?? path.blocks.find((b) => b.body)?.body ?? ''}` });
  }

  function openOwnPathMenu() {
    if (!path) return;
    Alert.alert(path.title, undefined, [
      { text: 'Share', onPress: sharePath },
      {
        text: 'Delete Path',
        style: 'destructive',
        onPress: () => {
          Alert.alert('Delete this Path?', 'The public Path and its comments will be removed. Anything someone carried to a Map remains on their Map.', [
            { text: 'Cancel', style: 'cancel' },
            {
              text: 'Delete',
              style: 'destructive',
              onPress: async () => {
                await removePath(path.id);
                router.replace('/paths');
              },
            },
          ]);
        },
      },
      { text: 'Cancel', style: 'cancel' },
    ]);
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.topbar}>
        <Pressable onPress={() => router.back()} hitSlop={12}><Text style={styles.back}>‹</Text></Pressable>
        <View style={styles.tabs}>
          <View style={[styles.tab, styles.tabActive]}><Text style={[styles.tabText, styles.tabTextActive]}>Path</Text></View>
          <Pressable onPress={() => router.push(`/comments/${path.id}`)} style={styles.tab}><Text style={styles.tabText}>Comments {commentCount}</Text></Pressable>
        </View>
        <Pressable onPress={isOwnPath ? openOwnPathMenu : sharePath} hitSlop={12}><Text style={styles.more}>{isOwnPath ? '•••' : '↗'}</Text></Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Pressable
          onPress={() => !isOwnPath && router.push({ pathname: '/creator/[name]', params: { name: path.creator } })}
          style={styles.authorBar}
        >
          <View style={styles.avatar}><Text style={styles.avatarText}>{initials(path.creator)}</Text></View>
          <View style={styles.authorCopy}>
            <View style={styles.nameLine}>
              <Text style={styles.creator}>{path.creator}</Text>
              {!isOwnPath && profile.verifiedLabel ? <Text style={styles.verified}>· {profile.verifiedLabel}</Text> : null}
            </View>
            <Text style={styles.handle}>{isOwnPath ? '@you' : profile.handle}</Text>
          </View>
          {!isOwnPath ? (
            <Pressable
              onPress={(event) => { event.stopPropagation(); toggleFollowCreator(path.creator); }}
              style={[styles.follow, following && styles.following]}
            >
              <Text style={[styles.followText, following && styles.followingText]}>{following ? 'Following' : 'Follow'}</Text>
            </Pressable>
          ) : null}
        </Pressable>

        <View style={styles.header}>
          <Text style={styles.shelf}>{(path.shelf ?? 'table').toUpperCase()}</Text>
          <Text style={styles.title}>{path.title}</Text>
          {path.intro ? <Text style={styles.intro}>{path.intro}</Text> : null}
        </View>

        {path.coverImageUri ? <Image source={{ uri: path.coverImageUri }} style={styles.cover} resizeMode="cover" /> : null}

        <View style={styles.work}>
          {path.blocks.map((block) => {
            const label = blockLabel(block);
            if (block.kind === 'image' && block.imageUri) {
              return (
                <Pressable
                  key={block.id}
                  delayLongPress={450}
                  onLongPress={() => router.push({ pathname: '/carry', params: { pathId: path.id, itemType: 'block', itemId: block.id } })}
                  style={styles.block}
                >
                  <Image source={{ uri: block.imageUri }} style={styles.inlineImage} resizeMode="cover" />
                  {block.caption ? <Text style={styles.caption}>{block.caption}</Text> : null}
                </Pressable>
              );
            }
            return (
              <Pressable
                key={block.id}
                delayLongPress={450}
                onLongPress={() => router.push({ pathname: '/carry', params: { pathId: path.id, itemType: 'block', itemId: block.id } })}
                style={styles.block}
              >
                {label ? <Text style={styles.blockLabel}>{label}</Text> : null}
                {block.title ? <Text style={styles.blockTitle}>{block.title}</Text> : null}
                <Text selectable style={[styles.body, block.kind === 'poem' && styles.poem, block.kind === 'question' && styles.questionBlock]}>{block.body}</Text>
                {block.source ? <Text style={styles.source}>{block.source}</Text> : null}
              </Pressable>
            );
          })}
        </View>

        <Text style={styles.longPressHint}>Long-press a passage if only that part stays with you.</Text>
        <View style={styles.tableDoor}>
          <Pressable onPress={() => router.push(`/comments/${path.id}`)} style={styles.tableDoorRow}>
            <View>
              <Text style={styles.tableDoorTitle}>At the table</Text>
              <Text style={styles.tableDoorCopy}>{commentCount ? `${commentCount} ${commentCount === 1 ? 'voice' : 'voices'} around this Path` : 'Be the first to leave something'}</Text>
            </View>
            <Text style={styles.arrow}>›</Text>
          </Pressable>
        </View>
      </ScrollView>

      <View style={styles.actionBar}>
        <Pressable onPress={() => router.push({ pathname: '/carry', params: { pathId: path.id, itemType: 'path', itemId: path.id } })} style={styles.action}>
          <Text style={styles.actionIcon}>◇</Text><Text style={styles.actionText}>Carry</Text>
        </Pressable>
        <Pressable onPress={() => router.push(`/comments/${path.id}`)} style={styles.action}>
          <Text style={styles.actionIcon}>◌</Text><Text style={styles.actionText}>{commentCount}</Text>
        </Pressable>
        <Pressable onPress={sharePath} style={styles.action}>
          <Text style={styles.actionIcon}>↗</Text><Text style={styles.actionText}>Share</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  missingWrap: { padding: 16 },
  missing: { fontFamily: serif, fontSize: 28, color: colors.text, marginTop: 20 },
  topbar: { height: 58, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center' },
  back: { width: 38, fontFamily: sans, fontSize: 34, lineHeight: 36, color: colors.text, fontWeight: '200' },
  more: { width: 38, textAlign: 'right', fontFamily: sans, fontSize: 17, color: colors.text },
  tabs: { flex: 1, alignSelf: 'center', flexDirection: 'row', justifyContent: 'center', backgroundColor: colors.soft, borderRadius: 18, padding: 3, maxWidth: 210 },
  tab: { flex: 1, minHeight: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  tabActive: { backgroundColor: colors.background, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 4, shadowOffset: { width: 0, height: 2 }, elevation: 1 },
  tabText: { fontFamily: sans, fontSize: 10, color: colors.muted },
  tabTextActive: { color: colors.text, fontWeight: '600' },
  content: { paddingHorizontal: 16, paddingBottom: 92 },
  authorBar: { minHeight: 60, flexDirection: 'row', alignItems: 'center', gap: 10 },
  avatar: { width: 38, height: 38, borderRadius: 19, backgroundColor: colors.soft, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontFamily: sans, fontSize: 10, color: colors.text, fontWeight: '600' },
  authorCopy: { flex: 1 },
  nameLine: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  creator: { fontFamily: sans, fontSize: 12, color: colors.text, fontWeight: '600' },
  verified: { fontFamily: sans, fontSize: 7.5, color: colors.muted, backgroundColor: colors.soft, paddingHorizontal: 6, paddingVertical: 3, borderRadius: 8 },
  handle: { fontFamily: sans, fontSize: 9, color: colors.muted, marginTop: 2 },
  follow: { minWidth: 70, minHeight: 32, borderRadius: 16, backgroundColor: colors.text, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12 },
  following: { backgroundColor: colors.soft },
  followText: { fontFamily: sans, fontSize: 9, color: colors.inverse, fontWeight: '600' },
  followingText: { color: colors.muted },
  header: { paddingTop: 12 },
  shelf: { fontFamily: sans, fontSize: 8.5, letterSpacing: 1.1, color: colors.tertiary },
  title: { fontFamily: serif, fontSize: 34, lineHeight: 41, color: colors.text, marginTop: 8 },
  intro: { fontFamily: sans, fontSize: 13, lineHeight: 21, color: colors.muted, marginTop: 11 },
  cover: { width: '100%', aspectRatio: 1.55, borderRadius: 18, marginTop: 18, backgroundColor: colors.soft },
  work: { paddingTop: 16 },
  block: { paddingVertical: 13 },
  blockLabel: { fontFamily: sans, fontSize: 8, letterSpacing: 1, color: colors.tertiary, marginBottom: 8 },
  blockTitle: { fontFamily: serif, fontSize: 22, lineHeight: 28, color: colors.text, marginBottom: 8 },
  body: { fontFamily: serif, fontSize: 18, lineHeight: 30, color: colors.text },
  poem: { lineHeight: 33 },
  questionBlock: { fontStyle: 'italic' },
  source: { fontFamily: sans, fontSize: 10, lineHeight: 16, color: colors.muted, marginTop: 10 },
  inlineImage: { width: '100%', aspectRatio: 1.42, borderRadius: 18, backgroundColor: colors.soft },
  caption: { fontFamily: sans, fontSize: 9.5, lineHeight: 15, color: colors.muted, marginTop: 7 },
  longPressHint: { fontFamily: sans, fontSize: 8.5, color: colors.tertiary, marginTop: 18 },
  tableDoor: { marginTop: 26 },
  tableDoorRow: { minHeight: 78, borderRadius: 22, backgroundColor: colors.soft, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  tableDoorTitle: { fontFamily: serif, fontSize: 19, color: colors.text },
  tableDoorCopy: { fontFamily: sans, fontSize: 9.5, color: colors.muted, marginTop: 4 },
  arrow: { fontFamily: sans, fontSize: 25, color: colors.tertiary },
  actionBar: { minHeight: 58, marginHorizontal: 12, marginBottom: 8, paddingHorizontal: 8, borderRadius: 29, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around', backgroundColor: colors.soft, shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 12, shadowOffset: { width: 0, height: 5 }, elevation: 4 },
  action: { minWidth: 82, minHeight: 44, borderRadius: 22, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  actionIcon: { fontFamily: sans, fontSize: 15, color: colors.text },
  actionText: { fontFamily: sans, fontSize: 9.5, color: colors.text, fontWeight: '600' },
});
