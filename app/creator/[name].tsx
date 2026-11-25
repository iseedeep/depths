import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native';
import { TapScale } from '@/components/TapScale';
import { useDepth } from '@/context/DepthContext';
import { seedComments } from '@/lib/comments';
import { creatorByName } from '@/lib/creators';
import { seedPaths } from '@/lib/paths';
import { colors, sans, serif } from '@/lib/theme';

type Tab = 'paths' | 'responses' | 'about';

function initials(name: string) {
  return name.split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase()).join('');
}

export default function CreatorProfileScreen() {
  const { name } = useLocalSearchParams<{ name: string }>();
  const decoded = decodeURIComponent(name ?? '');
  const profile = creatorByName(decoded);
  const { createdPaths, comments, isFollowingCreator, toggleFollowCreator } = useDepth();
  const [tab, setTab] = useState<Tab>('paths');
  const following = isFollowingCreator(profile.name);
  const paths = [...createdPaths, ...seedPaths].filter((path) => path.creator === profile.name);
  const responses = useMemo(() => [...seedComments, ...comments].filter((comment) => comment.author === profile.name), [comments, profile.name]);

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.topbar}>
        <Pressable onPress={() => router.back()} hitSlop={12}><Text style={styles.back}>‹</Text></Pressable>
        <Text style={styles.topTitle}>Profile</Text>
        <Text style={styles.more}>⋯</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.hero}>
          <View style={styles.avatar}><Text style={styles.avatarText}>{initials(profile.name)}</Text></View>
          <View style={styles.identity}>
            <View style={styles.nameLine}>
              <Text style={styles.name}>{profile.name}</Text>
              {profile.verifiedLabel ? <Text style={styles.verified}>{profile.verifiedLabel}</Text> : null}
            </View>
            <Text style={styles.handle}>{profile.handle}</Text>
          </View>
        </View>

        <Text style={styles.bio}>{profile.bio}</Text>
        {profile.focus ? <Text style={styles.focus}>{profile.focus}</Text> : null}

        <View style={styles.statsRow}>
          <Pressable onPress={() => router.push({ pathname: '/people', params: { mode: 'following', owner: profile.name } })} style={styles.stat}>
            <Text style={styles.statNumber}>{profile.followingCount ?? 0}</Text><Text style={styles.statLabel}>Following</Text>
          </Pressable>
          <Pressable onPress={() => router.push({ pathname: '/people', params: { mode: 'followers', owner: profile.name } })} style={styles.stat}>
            <Text style={styles.statNumber}>{(profile.followerCount ?? 0) + (following ? 1 : 0)}</Text><Text style={styles.statLabel}>Followers</Text>
          </Pressable>
          <View style={styles.stat}><Text style={styles.statNumber}>{paths.length || profile.pathCount || 0}</Text><Text style={styles.statLabel}>Paths</Text></View>
        </View>

        <Pressable onPress={() => toggleFollowCreator(profile.name)} style={[styles.follow, following && styles.following]}>
          <Text style={[styles.followText, following && styles.followingText]}>{following ? 'Following' : 'Follow'}</Text>
        </Pressable>

        <View style={styles.tabs}>
          {(['paths', 'responses', 'about'] as Tab[]).map((item) => (
            <Pressable key={item} onPress={() => setTab(item)} style={[styles.tab, tab === item && styles.tabActive]}>
              <Text style={[styles.tabText, tab === item && styles.tabTextActive]}>{item === 'paths' ? `Paths ${paths.length}` : item === 'responses' ? 'Responses' : 'About'}</Text>
            </Pressable>
          ))}
        </View>

        {tab === 'paths' ? (
          paths.length ? paths.map((path) => (
            <TapScale key={path.id} style={styles.pathRow} onPress={() => router.push(`/path/${path.id}`)}>
              <Text style={styles.pathMeta}>{(path.shelf ?? 'table').toUpperCase()}</Text>
              <Text style={styles.pathTitle}>{path.title}</Text>
              {path.intro ? <Text style={styles.pathIntro} numberOfLines={2}>{path.intro}</Text> : null}
            </TapScale>
          )) : <Text style={styles.empty}>Nothing left here yet.</Text>
        ) : null}

        {tab === 'responses' ? (
          responses.length ? responses.map((comment) => (
            <Pressable key={comment.id} onPress={() => router.push(`/comments/${comment.pathId}`)} style={styles.responseRow}>
              <Text style={styles.responseKind}>{comment.kind.toUpperCase()}</Text>
              <Text style={styles.responseBody}>{comment.body}</Text>
              <Text style={styles.responseOpen}>Open discussion →</Text>
            </Pressable>
          )) : <Text style={styles.empty}>No public responses yet.</Text>
        ) : null}

        {tab === 'about' ? (
          <View style={styles.about}>
            {profile.verifiedLabel ? <View style={styles.aboutRow}><Text style={styles.aboutLabel}>Background</Text><Text style={styles.aboutValue}>{profile.verifiedLabel}</Text></View> : null}
            {profile.focus ? <View style={styles.aboutRow}><Text style={styles.aboutLabel}>Thinking through</Text><Text style={styles.aboutValue}>{profile.focus}</Text></View> : null}
            <View style={styles.aboutRow}><Text style={styles.aboutLabel}>On Depth</Text><Text style={styles.aboutValue}>{paths.length || profile.pathCount || 0} Paths left for others.</Text></View>
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  topbar: { height: 58, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center' },
  back: { width: 42, fontFamily: sans, fontSize: 34, lineHeight: 36, color: colors.text, fontWeight: '200' },
  topTitle: { flex: 1, textAlign: 'center', fontFamily: sans, fontSize: 14, color: colors.text, fontWeight: '600' },
  more: { width: 42, textAlign: 'right', fontFamily: sans, fontSize: 18, color: colors.text },
  content: { paddingHorizontal: 14, paddingBottom: 100 },
  hero: { marginTop: 12, flexDirection: 'row', alignItems: 'center', gap: 14 },
  avatar: { width: 76, height: 76, borderRadius: 38, backgroundColor: colors.soft, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontFamily: serif, fontSize: 23, color: colors.text },
  identity: { flex: 1, minWidth: 0 },
  nameLine: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  name: { fontFamily: serif, fontSize: 29, color: colors.text },
  verified: { fontFamily: sans, fontSize: 7.5, color: colors.muted, backgroundColor: colors.soft, paddingHorizontal: 7, paddingVertical: 4, borderRadius: 9 },
  handle: { fontFamily: sans, fontSize: 10, color: colors.muted, marginTop: 3 },
  bio: { fontFamily: sans, fontSize: 12.5, lineHeight: 19, color: colors.text, marginTop: 17 },
  focus: { fontFamily: sans, fontSize: 9.5, color: colors.muted, marginTop: 9 },
  statsRow: { marginTop: 18, flexDirection: 'row', gap: 28 },
  stat: { minWidth: 62 },
  statNumber: { fontFamily: sans, fontSize: 16, color: colors.text, fontWeight: '700' },
  statLabel: { fontFamily: sans, fontSize: 9, color: colors.muted, marginTop: 3 },
  follow: { marginTop: 18, minHeight: 42, borderRadius: 21, backgroundColor: colors.text, alignItems: 'center', justifyContent: 'center' },
  following: { backgroundColor: colors.soft },
  followText: { fontFamily: sans, fontSize: 11, color: colors.inverse, fontWeight: '600' },
  followingText: { color: colors.muted },
  tabs: { marginTop: 20, alignSelf: 'flex-start', flexDirection: 'row', backgroundColor: colors.soft, borderRadius: 18, padding: 3 },
  tab: { minHeight: 32, minWidth: 80, borderRadius: 16, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 9 },
  tabActive: { backgroundColor: colors.background, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 4, shadowOffset: { width: 0, height: 2 }, elevation: 1 },
  tabText: { fontFamily: sans, fontSize: 10, color: colors.muted },
  tabTextActive: { color: colors.text, fontWeight: '600' },
  pathRow: { marginTop: 11, padding: 15, borderRadius: 20, backgroundColor: colors.soft },
  pathMeta: { fontFamily: sans, fontSize: 8, color: colors.tertiary, letterSpacing: 0.7 },
  pathTitle: { fontFamily: serif, fontSize: 20, lineHeight: 26, color: colors.text, marginTop: 5 },
  pathIntro: { fontFamily: sans, fontSize: 10.5, lineHeight: 16, color: colors.muted, marginTop: 5 },
  responseRow: { marginTop: 11, padding: 15, borderRadius: 20, backgroundColor: colors.soft },
  responseKind: { fontFamily: sans, fontSize: 8, color: colors.tertiary, letterSpacing: 0.7 },
  responseBody: { fontFamily: serif, fontSize: 15, lineHeight: 23, color: colors.text, marginTop: 6 },
  responseOpen: { fontFamily: sans, fontSize: 9, color: colors.muted, marginTop: 9 },
  about: { paddingTop: 11, gap: 10 },
  aboutRow: { padding: 15, borderRadius: 18, backgroundColor: colors.soft },
  aboutLabel: { fontFamily: sans, fontSize: 8.5, color: colors.tertiary, letterSpacing: 0.7 },
  aboutValue: { fontFamily: sans, fontSize: 12, lineHeight: 18, color: colors.text, marginTop: 6 },
  empty: { fontFamily: serif, fontSize: 16, color: colors.muted, paddingVertical: 28 },
});
