import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { Screen } from '@/components/Screen';
import { TapScale } from '@/components/TapScale';
import { useDepth } from '@/context/DepthContext';
import { useAuth } from '@/context/AuthContext';
import { seedComments } from '@/lib/comments';
import { colors, sans, serif } from '@/lib/theme';

type Tab = 'paths' | 'responses' | 'about';

export default function ProfileScreen() {
  const { createdPaths, comments, mapItems, mapPoints, followingCreators, removePath } = useDepth();
  const { profile, user, signOut } = useAuth();
  const [tab, setTab] = useState<Tab>('paths');
  const displayName = profile?.display_name || user?.email?.split('@')[0] || 'You';
  const handle = profile?.handle ? `@${profile.handle}` : '@depth';
  const avatarLetter = displayName.trim().charAt(0).toUpperCase() || 'Y';
  const myResponses = useMemo(() => [...seedComments, ...comments].filter((comment) => comment.author === 'You'), [comments]);

  return (
    <Screen contentStyle={styles.screen}>
      <View style={styles.topbar}>
        <Text style={styles.pageTitle}>You</Text>
        <Pressable onPress={() => router.push('/about')} hitSlop={12} style={styles.roundButton}><Text style={styles.settings}>•••</Text></Pressable>
      </View>

      <View style={styles.heroCard}>
        <View style={styles.heroTop}>
          <View style={styles.avatar}><Text style={styles.avatarText}>{avatarLetter}</Text></View>
          <View style={styles.identity}>
            <Text style={styles.name}>{displayName}</Text>
            <Text style={styles.handle}>{handle}</Text>
          </View>
        </View>
        <Text style={styles.bio}>What you leave is public. What you carry stays yours.</Text>

        <View style={styles.stats}>
          <Pressable onPress={() => router.push({ pathname: '/people', params: { mode: 'following', owner: 'You' } })} style={styles.stat}>
            <Text style={styles.number}>{followingCreators.length}</Text><Text style={styles.label}>Following</Text>
          </Pressable>
          <View style={styles.stat}><Text style={styles.number}>0</Text><Text style={styles.label}>Followers</Text></View>
          <View style={styles.stat}><Text style={styles.number}>{createdPaths.length}</Text><Text style={styles.label}>Paths</Text></View>
        </View>
      </View>

      <View style={styles.quickRow}>
        <TapScale style={styles.quick} onPress={() => router.push('/create-path')}>
          <View style={styles.quickIconWrap}><Text style={styles.quickIcon}>＋</Text></View>
          <Text style={styles.quickTitle}>Create</Text>
          <Text style={styles.quickCopy}>Paths and drafts</Text>
        </TapScale>
        <TapScale style={styles.quick} onPress={() => router.push('/map')}>
          <View style={styles.quickIconWrap}><Text style={styles.quickIcon}>◇</Text></View>
          <Text style={styles.quickTitle}>Your Map</Text>
          <Text style={styles.quickCopy}>{mapPoints.length} places · {mapItems.length} kept</Text>
        </TapScale>
      </View>

      <View style={styles.tabs}>
        {(['paths', 'responses', 'about'] as Tab[]).map((item) => (
          <Pressable key={item} onPress={() => setTab(item)} style={[styles.tab, tab === item && styles.tabActive]}>
            <Text style={[styles.tabText, tab === item && styles.tabTextActive]}>{item === 'paths' ? 'Paths' : item === 'responses' ? 'Responses' : 'About'}</Text>
          </Pressable>
        ))}
      </View>

      <View style={styles.sectionContent}>
        {tab === 'paths' ? (
          createdPaths.length ? createdPaths.map((path) => (
            <View key={path.id} style={styles.pathCard}>
              <TapScale style={styles.pathOpen} onPress={() => router.push(`/path/${path.id}`)}>
                <Text style={styles.meta}>{(path.shelf ?? 'table').toUpperCase()}</Text>
                <Text style={styles.pathTitle}>{path.title}</Text>
                {path.intro ? <Text style={styles.pathIntro} numberOfLines={2}>{path.intro}</Text> : null}
              </TapScale>
              <Pressable
                hitSlop={10}
                onPress={() => Alert.alert('Delete this Path?', 'The public Path and its comments will be removed. Anything already carried stays on its Map.', [
                  { text: 'Cancel', style: 'cancel' },
                  { text: 'Delete', style: 'destructive', onPress: () => removePath(path.id) },
                ])}
                style={styles.deletePath}
              >
                <Text style={styles.deletePathText}>Delete</Text>
              </Pressable>
            </View>
          )) : (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyTitle}>Nothing left yet.</Text>
              <Pressable onPress={() => router.push('/create-path')} style={styles.emptyButton}><Text style={styles.emptyAction}>Leave your first Path</Text></Pressable>
            </View>
          )
        ) : null}

        {tab === 'responses' ? (
          myResponses.length ? myResponses.map((comment) => (
            <Pressable key={comment.id} onPress={() => router.push(`/comments/${comment.pathId}`)} style={styles.responseCard}>
              <Text style={styles.meta}>{comment.kind.toUpperCase()}</Text>
              <Text style={styles.responseBody}>{comment.body}</Text>
              <Text style={styles.open}>Open discussion ›</Text>
            </Pressable>
          )) : <View style={styles.emptyCard}><Text style={styles.emptyText}>No public responses yet.</Text></View>
        ) : null}

        {tab === 'about' ? (
          <View style={styles.aboutCard}>
            <View style={styles.aboutItem}><Text style={styles.aboutLabel}>Private</Text><Text style={styles.aboutValue}>Your Map and everything you carry into it.</Text></View>
            <View style={styles.aboutItem}><Text style={styles.aboutLabel}>Public</Text><Text style={styles.aboutValue}>Your Paths, comments, and the people you follow.</Text></View>
            <View style={styles.accountCard}>
              <View style={{ flex: 1, minWidth: 0 }}><Text style={styles.aboutLabel}>ACCOUNT</Text><Text style={styles.accountEmail} numberOfLines={1}>{user?.email ?? 'Signed in'}</Text></View>
              <Pressable onPress={() => Alert.alert('Sign out?', 'Your private data stays with this account.', [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Sign out', style: 'destructive', onPress: async () => { await signOut(); router.replace('/auth'); } },
              ])} style={styles.signOut}><Text style={styles.signOutText}>Sign out</Text></Pressable>
            </View>
          </View>
        ) : null}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: { paddingHorizontal: 14, paddingTop: 4 },
  topbar: { minHeight: 54, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  pageTitle: { fontFamily: serif, fontSize: 29, color: colors.text },
  roundButton: { width: 38, height: 38, borderRadius: 19, backgroundColor: colors.soft, alignItems: 'center', justifyContent: 'center' },
  settings: { fontFamily: sans, fontSize: 14, color: colors.text, letterSpacing: 1 },
  heroCard: { marginTop: 10, borderRadius: 24, backgroundColor: colors.soft, padding: 17 },
  heroTop: { flexDirection: 'row', alignItems: 'center', gap: 13 },
  avatar: { width: 68, height: 68, borderRadius: 34, backgroundColor: colors.background, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontFamily: serif, fontSize: 23, color: colors.text },
  identity: { flex: 1 },
  name: { fontFamily: serif, fontSize: 27, color: colors.text },
  handle: { fontFamily: sans, fontSize: 9.5, color: colors.muted, marginTop: 2 },
  bio: { fontFamily: sans, fontSize: 11.5, lineHeight: 18, color: colors.muted, marginTop: 14, maxWidth: 320 },
  stats: { flexDirection: 'row', gap: 26, marginTop: 17 },
  stat: { minWidth: 62 },
  number: { fontFamily: sans, fontSize: 16, color: colors.text, fontWeight: '700' },
  label: { fontFamily: sans, fontSize: 9, color: colors.muted, marginTop: 3 },
  quickRow: { flexDirection: 'row', gap: 10, marginTop: 12 },
  quick: { flex: 1, minHeight: 112, borderRadius: 22, backgroundColor: colors.soft, padding: 14 },
  quickIconWrap: { width: 34, height: 34, borderRadius: 17, backgroundColor: colors.background, alignItems: 'center', justifyContent: 'center' },
  quickIcon: { fontFamily: sans, fontSize: 17, color: colors.text },
  quickTitle: { fontFamily: sans, fontSize: 12, color: colors.text, fontWeight: '600', marginTop: 13 },
  quickCopy: { fontFamily: sans, fontSize: 9, lineHeight: 14, color: colors.muted, marginTop: 4 },
  tabs: { marginTop: 16, alignSelf: 'flex-start', flexDirection: 'row', backgroundColor: colors.soft, borderRadius: 18, padding: 3 },
  tab: { minHeight: 32, minWidth: 76, borderRadius: 16, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 9 },
  tabActive: { backgroundColor: colors.background, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 4, shadowOffset: { width: 0, height: 2 }, elevation: 1 },
  tabText: { fontFamily: sans, fontSize: 10, color: colors.muted },
  tabTextActive: { color: colors.text, fontWeight: '600' },
  sectionContent: { marginTop: 12, gap: 10 },
  pathCard: { borderRadius: 20, backgroundColor: colors.soft, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 10 },
  pathOpen: { flex: 1 },
  deletePath: { minHeight: 36, borderRadius: 18, backgroundColor: colors.background, paddingHorizontal: 12, alignItems: 'center', justifyContent: 'center' },
  deletePathText: { fontFamily: sans, fontSize: 9.5, color: colors.danger, fontWeight: '600' },
  meta: { fontFamily: sans, fontSize: 8, letterSpacing: 0.8, color: colors.tertiary },
  pathTitle: { fontFamily: serif, fontSize: 19, lineHeight: 25, color: colors.text, marginTop: 5 },
  pathIntro: { fontFamily: sans, fontSize: 10.5, lineHeight: 16, color: colors.muted, marginTop: 5 },
  responseCard: { borderRadius: 20, backgroundColor: colors.soft, padding: 15 },
  responseBody: { fontFamily: serif, fontSize: 15, lineHeight: 22, color: colors.text, marginTop: 6 },
  open: { fontFamily: sans, fontSize: 9, color: colors.muted, marginTop: 10 },
  emptyCard: { borderRadius: 20, backgroundColor: colors.soft, padding: 20, alignItems: 'center' },
  emptyTitle: { fontFamily: serif, fontSize: 19, color: colors.text },
  emptyButton: { minHeight: 38, borderRadius: 19, backgroundColor: colors.text, paddingHorizontal: 15, justifyContent: 'center', marginTop: 12 },
  emptyAction: { fontFamily: sans, fontSize: 10, color: colors.inverse, fontWeight: '600' },
  emptyText: { fontFamily: sans, fontSize: 11.5, color: colors.muted },
  aboutCard: { borderRadius: 20, backgroundColor: colors.soft, padding: 16, gap: 16 },
  aboutItem: { gap: 5 },
  accountCard: { marginTop: 2, borderRadius: 16, backgroundColor: colors.background, padding: 13, flexDirection: 'row', alignItems: 'center', gap: 10 },
  accountEmail: { fontFamily: sans, fontSize: 10.5, color: colors.muted, marginTop: 4 },
  signOut: { minHeight: 34, borderRadius: 17, backgroundColor: colors.softStrong, paddingHorizontal: 12, alignItems: 'center', justifyContent: 'center' },
  signOutText: { fontFamily: sans, fontSize: 9.5, color: colors.danger, fontWeight: '600' },
  aboutLabel: { fontFamily: sans, fontSize: 8.5, letterSpacing: 0.8, color: colors.tertiary, textTransform: 'uppercase' },
  aboutValue: { fontFamily: sans, fontSize: 12, lineHeight: 18, color: colors.text },
});
