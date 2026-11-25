import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useDepth } from '@/context/DepthContext';
import { creatorByName, seedCreators } from '@/lib/creators';
import { colors, sans, serif } from '@/lib/theme';

function initials(name: string) {
  return name.split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase()).join('');
}

export default function PeopleScreen() {
  const { mode = 'following', owner = 'You' } = useLocalSearchParams<{ mode?: string; owner?: string }>();
  const { followingCreators, isFollowingCreator, toggleFollowCreator } = useDepth();
  const decodedOwner = decodeURIComponent(owner);
  const isYou = decodedOwner === 'You';
  const ownerProfile = isYou ? null : creatorByName(decodedOwner);

  const names = mode === 'following'
    ? isYou
      ? followingCreators
      : seedCreators.filter((x) => x.name !== decodedOwner).slice(0, Math.min(4, ownerProfile?.followingCount ? 4 : 2)).map((x) => x.name)
    : seedCreators.filter((x) => x.name !== decodedOwner).slice(0, 4).map((x) => x.name);

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.topbar}>
        <Pressable onPress={() => router.back()}><Text style={styles.back}>‹</Text></Pressable>
        <Text style={styles.title}>{mode === 'followers' ? 'Followers' : 'Following'}</Text>
        <View style={styles.spacer} />
      </View>
      <ScrollView contentContainerStyle={styles.content}>
        {names.map((name) => {
          const profile = creatorByName(name);
          const following = isFollowingCreator(name);
          return (
            <View key={name} style={styles.row}>
              <Pressable onPress={() => router.push({ pathname: '/creator/[name]', params: { name } })} style={styles.person}>
                <View style={styles.avatar}><Text style={styles.avatarText}>{initials(name)}</Text></View>
                <View style={styles.copy}>
                  <Text style={styles.name}>{name}</Text>
                  <Text numberOfLines={1} style={styles.bio}>{profile.bio}</Text>
                </View>
              </Pressable>
              <Pressable onPress={() => toggleFollowCreator(name)} style={[styles.follow, following && styles.following]}>
                <Text style={[styles.followText, following && styles.followingText]}>{following ? 'Following' : 'Follow'}</Text>
              </Pressable>
            </View>
          );
        })}
        {!names.length ? <Text style={styles.empty}>No one here yet.</Text> : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  topbar: { height: 52, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.line },
  back: { width: 42, fontFamily: sans, fontSize: 34, lineHeight: 36, color: colors.text, fontWeight: '200' },
  title: { flex: 1, textAlign: 'center', fontFamily: sans, fontSize: 15, color: colors.text, fontWeight: '600' },
  spacer: { width: 42 },
  content: { paddingHorizontal: 16, paddingBottom: 40 },
  row: { minHeight: 72, flexDirection: 'row', alignItems: 'center', gap: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.line },
  person: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, minWidth: 0 },
  avatar: { width: 42, height: 42, borderRadius: 21, backgroundColor: '#F0F0F0', alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontFamily: sans, fontSize: 11, color: colors.text },
  copy: { flex: 1, minWidth: 0 },
  name: { fontFamily: sans, fontSize: 12, color: colors.text, fontWeight: '600' },
  bio: { fontFamily: serif, fontSize: 11, lineHeight: 17, color: colors.muted, marginTop: 4 },
  follow: { minWidth: 66, minHeight: 30, borderRadius: 5, backgroundColor: colors.text, alignItems: 'center', justifyContent: 'center' },
  following: { backgroundColor: colors.soft },
  followText: { fontFamily: sans, fontSize: 9, color: colors.inverse, fontWeight: '600' },
  followingText: { color: colors.muted },
  empty: { fontFamily: serif, fontSize: 16, color: colors.muted, marginTop: 30 },
});
