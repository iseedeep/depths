import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, SafeAreaView, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useDepth } from '@/context/DepthContext';
import { seedComments } from '@/lib/comments';
import { seedPaths } from '@/lib/paths';
import { colors, sans, serif } from '@/lib/theme';
import { CommentKind, PathComment } from '@/types';

const commentKinds: CommentKind[] = ['thought', 'question', 'connection', 'disagreement'];
type SortMode = 'default' | 'newest' | 'author';

export default function CommentsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { createdPaths, comments, addComment } = useDepth();
  const path = [...createdPaths, ...seedPaths].find((item) => item.id === id);
  const all = useMemo(() => [...seedComments, ...comments].filter((item) => item.pathId === id), [comments, id]);
  const [sort, setSort] = useState<SortMode>('default');
  const [body, setBody] = useState('');
  const [kind, setKind] = useState<CommentKind>('thought');
  const [replyingTo, setReplyingTo] = useState<PathComment | null>(null);
  const [showKinds, setShowKinds] = useState(false);

  const topLevel = useMemo(() => {
    let rows = all.filter((item) => !item.parentId);
    if (sort === 'newest') rows = [...rows].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    if (sort === 'author' && path) rows = [...rows].sort((a, b) => Number(b.author === path.creator) - Number(a.author === path.creator));
    return rows;
  }, [all, sort, path]);

  if (!path) {
    return <SafeAreaView style={styles.safe}><View style={styles.missing}><Pressable onPress={() => router.back()}><Text style={styles.back}>‹</Text></Pressable><Text style={styles.missingText}>This table is gone.</Text></View></SafeAreaView>;
  }

  async function postComment() {
    const clean = body.trim();
    if (!clean || !path) return;
    await addComment({
      id: `comment-${Date.now()}`,
      pathId: path.id,
      author: 'You',
      kind,
      body: clean,
      createdAt: new Date().toISOString(),
      parentId: replyingTo?.id,
    });
    setBody('');
    setReplyingTo(null);
    setKind('thought');
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.topbar}>
        <Pressable onPress={() => router.back()} hitSlop={12}><Text style={styles.back}>‹</Text></Pressable>
        <View style={styles.tabs}>
          <Pressable onPress={() => router.replace(`/path/${path.id}`)} style={styles.tab}><Text style={styles.tabText}>Path</Text></Pressable>
          <View style={[styles.tab, styles.tabActive]}><Text style={[styles.tabText, styles.tabTextActive]}>Comments {topLevel.length}</Text></View>
        </View>
        <Text style={styles.more}>⋯</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <View style={styles.context}>
          <Text style={styles.contextTitle}>{path.title}</Text>
          <Text style={styles.contextCreator}>{path.creator}</Text>
        </View>

        <View style={styles.sortRow}>
          {(['default', 'newest', 'author'] as SortMode[]).map((item) => (
            <Pressable key={item} onPress={() => setSort(item)} style={styles.sortTap}>
              <Text style={[styles.sortText, sort === item && styles.sortActive]}>{item === 'default' ? 'Default' : item === 'newest' ? 'Newest' : 'Author first'}</Text>
            </Pressable>
          ))}
        </View>

        {topLevel.length ? topLevel.map((comment) => {
          const replies = all.filter((item) => item.parentId === comment.id);
          const authorIsPathAuthor = comment.author === path.creator;
          return (
            <View key={comment.id} style={styles.thread}>
              <View style={styles.commentHead}>
                <View style={styles.avatar}><Text style={styles.avatarText}>{comment.author.slice(0, 1).toUpperCase()}</Text></View>
                <View style={styles.headCopy}>
                  <View style={styles.nameLine}><Text style={styles.author}>{comment.author}</Text>{authorIsPathAuthor ? <Text style={styles.authorMark}>AUTHOR</Text> : null}</View>
                  <Text style={styles.kind}>{comment.kind.toUpperCase()}</Text>
                </View>
              </View>
              <Text style={styles.commentBody}>{comment.body}</Text>
              <View style={styles.commentActions}>
                <Pressable onPress={() => setReplyingTo(comment)} hitSlop={8}><Text style={styles.action}>Reply</Text></Pressable>
                <Pressable onPress={() => router.push({ pathname: '/carry', params: { pathId: path.id, itemType: 'comment', itemId: comment.id } })} hitSlop={8}><Text style={styles.action}>◇ Carry</Text></Pressable>
              </View>
              {replies.length ? (
                <View style={styles.replies}>
                  {replies.map((reply) => (
                    <View key={reply.id} style={styles.reply}>
                      <Text style={styles.replyMeta}>{reply.author}{reply.author === path.creator ? ' · AUTHOR' : ''}</Text>
                      <Text style={styles.replyBody}>{reply.body}</Text>
                      <Pressable onPress={() => router.push({ pathname: '/carry', params: { pathId: path.id, itemType: 'comment', itemId: reply.id } })} hitSlop={8}><Text style={styles.replyCarry}>◇ Carry</Text></Pressable>
                    </View>
                  ))}
                </View>
              ) : null}
            </View>
          );
        }) : <Text style={styles.empty}>No one has spoken yet.</Text>}
      </ScrollView>

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {replyingTo ? (
          <View style={styles.replyBanner}>
            <Text numberOfLines={1} style={styles.replyBannerText}>Replying to {replyingTo.author}: {replyingTo.body}</Text>
            <Pressable onPress={() => setReplyingTo(null)}><Text style={styles.replyClose}>×</Text></Pressable>
          </View>
        ) : null}
        <View style={styles.composer}>
          <Pressable onPress={() => setShowKinds(true)} style={styles.kindButton}><Text style={styles.kindButtonText}>{kind}⌄</Text></Pressable>
          <TextInput
            value={body}
            onChangeText={setBody}
            placeholder={replyingTo ? 'Reply...' : 'Leave something at the table...'}
            placeholderTextColor={colors.muted}
            style={styles.input}
          />
          <Pressable disabled={!body.trim()} onPress={postComment} style={[styles.send, !body.trim() && styles.sendDisabled]}><Text style={styles.sendText}>↑</Text></Pressable>
        </View>
      </KeyboardAvoidingView>

      <Modal visible={showKinds} transparent animationType="fade" onRequestClose={() => setShowKinds(false)}>
        <Pressable style={styles.scrim} onPress={() => setShowKinds(false)}>
          <View style={styles.kindMenu}>
            {commentKinds.map((item) => (
              <Pressable key={item} onPress={() => { setKind(item); setShowKinds(false); }} style={styles.kindMenuRow}>
                <Text style={styles.kindMenuText}>{item}</Text>{item === kind ? <Text style={styles.check}>✓</Text> : null}
              </Pressable>
            ))}
          </View>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  missing: { padding: 16 },
  missingText: { fontFamily: serif, fontSize: 26, color: colors.text, marginTop: 18 },
  topbar: { height: 58, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center' },
  back: { width: 38, fontFamily: sans, fontSize: 34, lineHeight: 36, color: colors.text, fontWeight: '200' },
  more: { width: 38, textAlign: 'right', fontFamily: sans, fontSize: 18, color: colors.text },
  tabs: { flex: 1, alignSelf: 'center', flexDirection: 'row', justifyContent: 'center', backgroundColor: colors.soft, borderRadius: 18, padding: 3, maxWidth: 210 },
  tab: { flex: 1, minHeight: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  tabActive: { backgroundColor: colors.background, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 4, shadowOffset: { width: 0, height: 2 }, elevation: 1 },
  tabText: { fontFamily: sans, fontSize: 10, color: colors.muted },
  tabTextActive: { color: colors.text, fontWeight: '600' },
  content: { paddingHorizontal: 14, paddingBottom: 28 },
  context: { marginTop: 4, borderRadius: 20, backgroundColor: colors.soft, padding: 15 },
  contextTitle: { fontFamily: serif, fontSize: 20, lineHeight: 25, color: colors.text },
  contextCreator: { fontFamily: sans, fontSize: 9, color: colors.muted, marginTop: 4 },
  sortRow: { marginTop: 12, alignSelf: 'flex-start', flexDirection: 'row', backgroundColor: colors.soft, borderRadius: 17, padding: 3 },
  sortTap: { minHeight: 30, borderRadius: 15, justifyContent: 'center', paddingHorizontal: 12 },
  sortText: { fontFamily: sans, fontSize: 9.5, color: colors.muted },
  sortActive: { color: colors.text, fontWeight: '600' },
  thread: { marginTop: 12, borderRadius: 22, backgroundColor: colors.soft, padding: 15 },
  commentHead: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  avatar: { width: 34, height: 34, borderRadius: 17, backgroundColor: colors.background, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontFamily: sans, fontSize: 10, color: colors.text, fontWeight: '600' },
  headCopy: { flex: 1 },
  nameLine: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  author: { fontFamily: sans, fontSize: 11, color: colors.text, fontWeight: '600' },
  authorMark: { fontFamily: sans, fontSize: 7, color: colors.muted, backgroundColor: colors.background, paddingHorizontal: 6, paddingVertical: 3, borderRadius: 8 },
  kind: { fontFamily: sans, fontSize: 8, color: colors.tertiary, marginTop: 3, letterSpacing: 0.5 },
  commentBody: { fontFamily: serif, fontSize: 16, lineHeight: 25, color: colors.text, marginTop: 11 },
  commentActions: { marginTop: 12, flexDirection: 'row', gap: 8 },
  action: { fontFamily: sans, fontSize: 9.5, color: colors.text, backgroundColor: colors.background, paddingHorizontal: 11, paddingVertical: 7, borderRadius: 14, overflow: 'hidden' },
  replies: { marginTop: 14, marginLeft: 34, backgroundColor: colors.background, borderRadius: 16, paddingHorizontal: 12 },
  reply: { paddingVertical: 11 },
  replyMeta: { fontFamily: sans, fontSize: 9, color: colors.muted },
  replyBody: { fontFamily: serif, fontSize: 14, lineHeight: 22, color: colors.text, marginTop: 4 },
  replyCarry: { fontFamily: sans, fontSize: 8.5, color: colors.muted, marginTop: 7 },
  empty: { fontFamily: serif, fontSize: 16, color: colors.muted, paddingVertical: 28 },
  replyBanner: { minHeight: 38, marginHorizontal: 12, marginBottom: 6, paddingHorizontal: 13, borderRadius: 19, backgroundColor: colors.soft, flexDirection: 'row', alignItems: 'center', gap: 12 },
  replyBannerText: { flex: 1, fontFamily: sans, fontSize: 9, color: colors.muted },
  replyClose: { fontFamily: sans, fontSize: 16, color: colors.muted },
  composer: { minHeight: 62, marginHorizontal: 10, marginBottom: 8, paddingHorizontal: 8, borderRadius: 31, flexDirection: 'row', alignItems: 'center', gap: 7, backgroundColor: colors.soft, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 3 },
  kindButton: { minHeight: 36, paddingHorizontal: 8, justifyContent: 'center' },
  kindButtonText: { fontFamily: sans, fontSize: 9, color: colors.muted },
  input: { flex: 1, minHeight: 40, paddingHorizontal: 7, fontFamily: sans, fontSize: 13, color: colors.text },
  send: { width: 38, height: 38, borderRadius: 19, backgroundColor: colors.text, alignItems: 'center', justifyContent: 'center' },
  sendDisabled: { opacity: 0.2 },
  sendText: { fontFamily: sans, fontSize: 16, color: colors.inverse },
  scrim: { flex: 1, backgroundColor: colors.overlay, justifyContent: 'flex-end' },
  kindMenu: { backgroundColor: colors.background, paddingHorizontal: 14, paddingTop: 10, paddingBottom: 28, borderTopLeftRadius: 30, borderTopRightRadius: 30 },
  kindMenuRow: { minHeight: 50, borderRadius: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12 },
  kindMenuText: { fontFamily: sans, fontSize: 13, color: colors.text },
  check: { fontFamily: sans, fontSize: 13, color: colors.text },
});
