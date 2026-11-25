import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Image, Pressable, Share, StyleSheet, Text, View } from 'react-native';
import { Screen } from '@/components/Screen';
import { TapScale } from '@/components/TapScale';
import { useDepth } from '@/context/DepthContext';
import { seedComments } from '@/lib/comments';
import { creatorByName } from '@/lib/creators';
import { seedPaths } from '@/lib/paths';
import { colors, sans, serif } from '@/lib/theme';
import { DepthPath } from '@/types';

function initials(name: string) {
  return name.split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase()).join('');
}

function relativeTime(iso?: string) {
  if (!iso) return 'recently';
  const diff = Date.now() - new Date(iso).getTime();
  const hours = Math.max(1, Math.floor(diff / 3_600_000));
  if (hours < 24) return `${hours}h`;
  return `${Math.floor(hours / 24)}d`;
}

function FeedPath({ path, voices }: { path: DepthPath; voices: number }) {
  const profile = creatorByName(path.creator);
  const firstImage = path.coverImageUri || path.blocks.find((b) => b.kind === 'image' && b.imageUri)?.imageUri;
  const excerpt = path.intro || path.blocks.find((b) => b.body)?.body || '';
  const { isFollowingCreator, toggleFollowCreator } = useDepth();
  const following = path.creator !== 'You' && isFollowingCreator(path.creator);

  return (
    <TapScale style={styles.postCard} onPress={() => router.push(`/path/${path.id}`)}>
      <View style={styles.authorRow}>
        <Pressable
          onPress={(event) => {
            event.stopPropagation();
            if (path.creator !== 'You') router.push({ pathname: '/creator/[name]', params: { name: path.creator } });
          }}
          style={styles.authorTap}
        >
          <View style={styles.avatar}><Text style={styles.avatarText}>{initials(path.creator)}</Text></View>
          <View style={styles.authorCopy}>
            <View style={styles.nameLine}>
              <Text style={styles.author}>{path.creator}</Text>
              {profile.verifiedLabel ? <Text style={styles.badge}>{profile.verifiedLabel}</Text> : null}
            </View>
            <Text style={styles.handle}>{profile.handle} · {relativeTime(path.createdAt)}</Text>
          </View>
        </Pressable>
        {path.creator !== 'You' ? (
          <Pressable
            onPress={(event) => { event.stopPropagation(); toggleFollowCreator(path.creator); }}
            hitSlop={10}
            style={[styles.follow, following && styles.following]}
          >
            <Text style={[styles.followText, following && styles.followingText]}>{following ? 'Following' : 'Follow'}</Text>
          </Pressable>
        ) : null}
      </View>

      {firstImage ? <Image source={{ uri: firstImage }} style={styles.heroImage} resizeMode="cover" /> : null}

      <View style={styles.content}>
        <Text style={styles.shelf}>{(path.shelf ?? 'table').toUpperCase()}</Text>
        <Text style={styles.postTitle}>{path.title}</Text>
        {excerpt ? <Text style={styles.excerpt} numberOfLines={3}>{excerpt}</Text> : null}
      </View>

      <View style={styles.postFooter}>
        <Pressable
          onPress={(event) => {
            event.stopPropagation();
            router.push({ pathname: '/carry', params: { pathId: path.id, itemType: 'path', itemId: path.id } });
          }}
          hitSlop={8}
          style={styles.footerAction}
        >
          <Text style={styles.footerIcon}>◇</Text><Text style={styles.footerText}>Carry</Text>
        </Pressable>
        <Pressable onPress={(event) => { event.stopPropagation(); router.push(`/comments/${path.id}`); }} hitSlop={8} style={styles.footerAction}>
          <Text style={styles.footerIcon}>◌</Text><Text style={styles.footerText}>{voices}</Text>
        </Pressable>
        <Pressable onPress={(event) => { event.stopPropagation(); Share.share({ message: `${path.title} — ${path.creator}\n\n${excerpt}` }); }} hitSlop={8} style={[styles.footerAction, styles.shareAction]}>
          <Text style={styles.footerIcon}>↗</Text>
        </Pressable>
      </View>
    </TapScale>
  );
}

export default function HomeScreen() {
  const { createdPaths, comments, followingCreators } = useDepth();
  const [mode, setMode] = useState<'discover' | 'following'>('discover');
  const allPaths = useMemo(() => [...createdPaths, ...seedPaths], [createdPaths]);
  const allComments = useMemo(() => [...seedComments, ...comments], [comments]);
  const shown = mode === 'following' ? allPaths.filter((path) => followingCreators.includes(path.creator)) : allPaths;

  return (
    <Screen contentStyle={styles.screen}>
      <View style={styles.topbar}>
        <Text style={styles.brand}>Depth</Text>
        <View style={styles.topActions}>
          <Pressable onPress={() => router.push('/paths')} hitSlop={12} style={styles.iconButton}><Text style={styles.topIcon}>⌕</Text></Pressable>
          <Pressable onPress={() => router.push('/about')} hitSlop={12} style={styles.iconButton}><Text style={styles.topIcon}>•••</Text></Pressable>
        </View>
      </View>

      <View style={styles.switcher}>
        <Pressable onPress={() => setMode('discover')} style={[styles.switchTab, mode === 'discover' && styles.switchActive]}>
          <Text style={[styles.switchText, mode === 'discover' && styles.switchTextActive]}>Discover</Text>
        </Pressable>
        <Pressable onPress={() => setMode('following')} style={[styles.switchTab, mode === 'following' && styles.switchActive]}>
          <Text style={[styles.switchText, mode === 'following' && styles.switchTextActive]}>Following</Text>
        </Pressable>
      </View>

      <View style={styles.feed}>
        {mode === 'following' && shown.length === 0 ? (
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>Your table is quiet.</Text>
            <Text style={styles.emptyCopy}>Follow people whose work you want to encounter again.</Text>
            <Pressable onPress={() => router.push('/paths')} style={styles.browseButton}><Text style={styles.browse}>Find people</Text></Pressable>
          </View>
        ) : shown.map((path) => (
          <FeedPath
            key={path.id}
            path={path}
            voices={allComments.filter((comment) => comment.pathId === path.id && !comment.parentId).length}
          />
        ))}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: { paddingHorizontal: 14, paddingTop: 4 },
  topbar: { minHeight: 56, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  brand: { fontFamily: serif, fontSize: 29, lineHeight: 34, color: colors.text },
  topActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  iconButton: { width: 38, height: 38, borderRadius: 19, backgroundColor: colors.soft, alignItems: 'center', justifyContent: 'center' },
  topIcon: { fontFamily: sans, fontSize: 16, color: colors.text },
  switcher: { alignSelf: 'flex-start', marginTop: 6, flexDirection: 'row', borderRadius: 18, backgroundColor: colors.soft, padding: 3 },
  switchTab: { minHeight: 32, minWidth: 86, borderRadius: 16, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 10 },
  switchActive: { backgroundColor: colors.background, shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 5, shadowOffset: { width: 0, height: 2 }, elevation: 2 },
  switchText: { fontFamily: sans, fontSize: 10.5, color: colors.muted },
  switchTextActive: { color: colors.text, fontWeight: '600' },
  feed: { marginTop: 14, gap: 12 },
  postCard: { borderRadius: 22, backgroundColor: colors.soft, padding: 14, overflow: 'hidden' },
  authorRow: { minHeight: 40, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  authorTap: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 9, minWidth: 0 },
  avatar: { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.background, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontFamily: sans, fontSize: 10, color: colors.text, fontWeight: '600' },
  authorCopy: { flex: 1, minWidth: 0 },
  nameLine: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  author: { fontFamily: sans, fontSize: 12, color: colors.text, fontWeight: '600' },
  badge: { fontFamily: sans, fontSize: 7.5, color: colors.muted, backgroundColor: colors.background, paddingHorizontal: 6, paddingVertical: 3, borderRadius: 8 },
  handle: { fontFamily: sans, fontSize: 9, color: colors.muted, marginTop: 2 },
  follow: { minWidth: 66, minHeight: 30, borderRadius: 15, backgroundColor: colors.text, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 11 },
  following: { backgroundColor: colors.background },
  followText: { fontFamily: sans, fontSize: 9, color: colors.inverse, fontWeight: '600' },
  followingText: { color: colors.muted },
  heroImage: { width: '100%', height: 190, borderRadius: 16, backgroundColor: colors.softStrong, marginTop: 12 },
  content: { marginTop: 12 },
  shelf: { fontFamily: sans, fontSize: 8, letterSpacing: 1, color: colors.tertiary, marginBottom: 5 },
  postTitle: { fontFamily: serif, fontSize: 21, lineHeight: 27, color: colors.text },
  excerpt: { fontFamily: sans, fontSize: 11.5, lineHeight: 18, color: colors.muted, marginTop: 6 },
  postFooter: { marginTop: 13, flexDirection: 'row', alignItems: 'center', gap: 8 },
  footerAction: { minHeight: 34, borderRadius: 17, backgroundColor: colors.background, paddingHorizontal: 11, flexDirection: 'row', alignItems: 'center', gap: 5 },
  shareAction: { marginLeft: 'auto', width: 34, paddingHorizontal: 0, justifyContent: 'center' },
  footerIcon: { fontFamily: sans, fontSize: 11, color: colors.text },
  footerText: { fontFamily: sans, fontSize: 9.5, color: colors.text, fontWeight: '600' },
  empty: { borderRadius: 22, backgroundColor: colors.soft, padding: 24, alignItems: 'center', marginTop: 8 },
  emptyTitle: { fontFamily: serif, fontSize: 22, color: colors.text },
  emptyCopy: { fontFamily: sans, fontSize: 11.5, lineHeight: 18, color: colors.muted, textAlign: 'center', marginTop: 7, maxWidth: 280 },
  browseButton: { minHeight: 38, borderRadius: 19, backgroundColor: colors.text, paddingHorizontal: 16, justifyContent: 'center', marginTop: 16 },
  browse: { fontFamily: sans, fontSize: 10.5, color: colors.inverse, fontWeight: '600' },
});
