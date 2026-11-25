import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import {
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useDepth } from '@/context/DepthContext';
import { colors, sans, serif } from '@/lib/theme';
import { PathBlock, PathBlockKind, PathShelf } from '@/types';

const DRAFT_KEY = 'depth.compose.draft.v1';

type ExtraKind = 'writing' | 'image' | 'quote' | 'research' | 'fragment';
type ExtraDraft = { kind: ExtraKind; title: string; body: string; source: string; imageUri?: string; caption: string };

const blankExtra = (kind: ExtraKind): ExtraDraft => ({ kind, title: '', body: '', source: '', caption: '' });

export default function CreatePathScreen() {
  const { addPath } = useDepth();
  const [shelf, setShelf] = useState<PathShelf>('table');
  const [showShelf, setShowShelf] = useState(false);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [coverImageUri, setCoverImageUri] = useState<string | undefined>();
  const [extras, setExtras] = useState<PathBlock[]>([]);
  const [showTools, setShowTools] = useState(false);
  const [extraDraft, setExtraDraft] = useState<ExtraDraft | null>(null);
  const [tags, setTags] = useState('');
  const [showContext, setShowContext] = useState(false);
  const [draftNotice, setDraftNotice] = useState('');

  useEffect(() => {
    (async () => {
      const raw = await AsyncStorage.getItem(DRAFT_KEY);
      if (!raw) return;
      try {
        const d = JSON.parse(raw);
        setShelf(d.shelf ?? 'table');
        setTitle(d.title ?? '');
        setBody(d.body ?? '');
        setCoverImageUri(d.coverImageUri);
        setExtras(d.extras ?? []);
        setTags(d.tags ?? '');
        if (d.title || d.body || d.extras?.length || d.coverImageUri) setDraftNotice('Draft restored');
      } catch {}
    })();
  }, []);

  const canPublish = useMemo(() => {
    if (shelf === 'study' && !title.trim()) return false;
    return Boolean(body.trim() || extras.length || coverImageUri);
  }, [shelf, title, body, extras, coverImageUri]);

  async function saveDraft() {
    await AsyncStorage.setItem(DRAFT_KEY, JSON.stringify({ shelf, title, body, coverImageUri, extras, tags }));
    setDraftNotice('Draft saved');
    setTimeout(() => setDraftNotice(''), 1500);
  }

  async function pickCover() {
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.85, allowsEditing: false });
    if (!result.canceled) setCoverImageUri(result.assets[0].uri);
  }

  async function pickExtraImage() {
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.85, allowsEditing: false });
    if (!result.canceled) setExtraDraft({ ...blankExtra('image'), imageUri: result.assets[0].uri });
    setShowTools(false);
  }

  function addExtra() {
    if (!extraDraft) return;
    if (extraDraft.kind === 'image') {
      if (!extraDraft.imageUri) return;
      setExtras((prev) => [...prev, { id: `block-${Date.now()}`, kind: 'image', body: '', imageUri: extraDraft.imageUri, caption: extraDraft.caption.trim() || undefined }]);
    } else {
      if (!extraDraft.body.trim() && !extraDraft.title.trim()) return;
      setExtras((prev) => [...prev, {
        id: `block-${Date.now()}`,
        kind: extraDraft.kind as PathBlockKind,
        title: extraDraft.title.trim() || undefined,
        body: extraDraft.body.trim(),
        source: extraDraft.source.trim() || undefined,
      }]);
    }
    setExtraDraft(null);
  }

  async function publish() {
    if (!canPublish) return;
    const cleanBody = body.trim();
    const blocks: PathBlock[] = [];
    if (cleanBody) blocks.push({ id: `main-${Date.now()}`, kind: 'writing', body: cleanBody });
    blocks.push(...extras);
    const autoTitle = title.trim() || cleanBody.split(/\n+/)[0]?.slice(0, 48) || 'Untitled';
    await addPath({
      id: `path-${Date.now()}`,
      title: autoTitle,
      creator: 'You',
      intro: undefined,
      tags: tags.split(',').map((x) => x.trim()).filter(Boolean),
      shelf,
      blocks,
      coverImageUri,
      createdAt: new Date().toISOString(),
      isUserCreated: true,
    });
    await AsyncStorage.removeItem(DRAFT_KEY);
    router.replace('/profile');
  }

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.topbar}>
          <Pressable onPress={() => router.back()} hitSlop={12}><Text style={styles.back}>‹</Text></Pressable>
          <Pressable onPress={() => setShowShelf(true)} style={styles.modeButton}>
            <Text style={styles.modeText}>{shelf === 'table' ? 'Table' : 'Study'}⌄</Text>
          </Pressable>
          <Pressable onPress={saveDraft} hitSlop={10}><Text style={styles.draft}>Draft</Text></Pressable>
        </View>

        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          {draftNotice ? <Text style={styles.notice}>{draftNotice}</Text> : null}

          <View style={styles.mediaRow}>
            <Pressable onPress={pickCover} style={styles.coverBox}>
              {coverImageUri ? <Image source={{ uri: coverImageUri }} style={styles.cover} /> : <Text style={styles.bigPlus}>＋</Text>}
            </Pressable>
            <Pressable onPress={pickCover} style={styles.mediaAction}><Text style={styles.mediaActionText}>▧ Photo</Text></Pressable>
          </View>

          <View style={styles.titleRow}>
            <TextInput
              value={title}
              onChangeText={(v) => setTitle(v.slice(0, 60))}
              placeholder={shelf === 'study' ? 'Add a title' : 'Title (optional)'}
              placeholderTextColor="#C4C7CB"
              style={styles.titleInput}
            />
            <Text style={styles.counter}>{title.length}/60</Text>
          </View>

          <TextInput
            value={body}
            onChangeText={setBody}
            placeholder="Write something..."
            placeholderTextColor="#C4C7CB"
            multiline
            textAlignVertical="top"
            style={styles.bodyInput}
          />

          {extras.map((block, index) => (
            <View key={block.id} style={styles.extraBlock}>
              <View style={styles.extraHeader}>
                <Text style={styles.extraKind}>{block.kind.toUpperCase()}</Text>
                <Pressable onPress={() => setExtras((prev) => prev.filter((x) => x.id !== block.id))}><Text style={styles.remove}>Remove</Text></Pressable>
              </View>
              {block.kind === 'image' && block.imageUri ? <Image source={{ uri: block.imageUri }} style={styles.inlineImage} /> : null}
              {block.title ? <Text style={styles.extraTitle}>{block.title}</Text> : null}
              {block.body ? <Text style={styles.extraBody}>{block.body}</Text> : null}
              {block.source ? <Text style={styles.extraSource}>{block.source}</Text> : null}
              {block.caption ? <Text style={styles.extraSource}>{block.caption}</Text> : null}
            </View>
          ))}

          <Pressable onPress={() => setShowContext((v) => !v)} style={styles.contextToggle}>
            <Text style={styles.contextToggleText}>＋ Add context</Text>
          </Pressable>
          {showContext ? (
            <TextInput
              value={tags}
              onChangeText={setTags}
              placeholder="Topics, separated by commas"
              placeholderTextColor={colors.muted}
              style={styles.tagsInput}
            />
          ) : null}
        </ScrollView>

        <View style={styles.toolbar}>
          <Text style={styles.face}>☺</Text>
          <Pressable onPress={() => setShowTools(true)} style={styles.toolPlus}><Text style={styles.toolPlusText}>＋</Text></Pressable>
          <View style={styles.toolbarSpacer} />
          <Pressable disabled={!canPublish} onPress={publish} style={[styles.publish, !canPublish && styles.publishDisabled]}>
            <Text style={styles.publishText}>Publish</Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>

      <Modal visible={showShelf} transparent animationType="fade" onRequestClose={() => setShowShelf(false)}>
        <Pressable style={styles.scrim} onPress={() => setShowShelf(false)}>
          <View style={styles.menu}>
            <Text style={styles.menuTitle}>Where does this belong?</Text>
            <Pressable onPress={() => { setShelf('table'); setShowShelf(false); }} style={styles.menuRow}>
              <View><Text style={styles.menuRowTitle}>Table</Text><Text style={styles.menuRowCopy}>Poems, fragments, experience, conversation.</Text></View>
              {shelf === 'table' ? <Text style={styles.check}>✓</Text> : null}
            </Pressable>
            <Pressable onPress={() => { setShelf('study'); setShowShelf(false); }} style={styles.menuRow}>
              <View><Text style={styles.menuRowTitle}>Study</Text><Text style={styles.menuRowCopy}>Essays, research, sourced arguments.</Text></View>
              {shelf === 'study' ? <Text style={styles.check}>✓</Text> : null}
            </Pressable>
          </View>
        </Pressable>
      </Modal>

      <Modal visible={showTools} transparent animationType="slide" onRequestClose={() => setShowTools(false)}>
        <Pressable style={styles.scrimBottom} onPress={() => setShowTools(false)}>
          <View style={styles.toolSheet}>
            <View style={styles.grabber} />
            <Text style={styles.sheetTitle}>Add to the Path</Text>
            <View style={styles.toolGrid}>
              <Pressable onPress={pickExtraImage} style={styles.toolCell}><Text style={styles.toolCellIcon}>▧</Text><Text style={styles.toolCellText}>Photo</Text></Pressable>
              <Pressable onPress={() => { setExtraDraft(blankExtra('writing')); setShowTools(false); }} style={styles.toolCell}><Text style={styles.toolCellIcon}>¶</Text><Text style={styles.toolCellText}>Text</Text></Pressable>
              <Pressable onPress={() => { setExtraDraft(blankExtra('quote')); setShowTools(false); }} style={styles.toolCell}><Text style={styles.toolCellIcon}>“</Text><Text style={styles.toolCellText}>Quotation</Text></Pressable>
              <Pressable onPress={() => { setExtraDraft(blankExtra('research')); setShowTools(false); }} style={styles.toolCell}><Text style={styles.toolCellIcon}>⌘</Text><Text style={styles.toolCellText}>Source</Text></Pressable>
              <Pressable onPress={() => { setExtraDraft(blankExtra('fragment')); setShowTools(false); }} style={styles.toolCell}><Text style={styles.toolCellIcon}>…</Text><Text style={styles.toolCellText}>Fragment</Text></Pressable>
            </View>
          </View>
        </Pressable>
      </Modal>

      <Modal visible={Boolean(extraDraft)} transparent animationType="slide" onRequestClose={() => setExtraDraft(null)}>
        <View style={styles.editorScrim}>
          <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.editorSheet}>
            <View style={styles.editorTop}>
              <Pressable onPress={() => setExtraDraft(null)}><Text style={styles.editorCancel}>Cancel</Text></Pressable>
              <Text style={styles.editorTitle}>{extraDraft?.kind === 'image' ? 'Photo' : extraDraft?.kind === 'research' ? 'Source' : extraDraft?.kind === 'quote' ? 'Quotation' : extraDraft?.kind === 'fragment' ? 'Fragment' : 'Text'}</Text>
              <Pressable onPress={addExtra}><Text style={styles.editorDone}>Add</Text></Pressable>
            </View>
            {extraDraft?.kind === 'image' ? (
              <>
                {extraDraft.imageUri ? <Image source={{ uri: extraDraft.imageUri }} style={styles.editorPhoto} /> : null}
                <TextInput value={extraDraft.caption} onChangeText={(v) => setExtraDraft({ ...extraDraft, caption: v })} placeholder="Caption (optional)" placeholderTextColor={colors.muted} style={styles.editorLine} />
              </>
            ) : extraDraft ? (
              <>
                {extraDraft.kind === 'research' || extraDraft.kind === 'writing' ? <TextInput value={extraDraft.title} onChangeText={(v) => setExtraDraft({ ...extraDraft, title: v })} placeholder="Heading (optional)" placeholderTextColor={colors.muted} style={styles.editorLine} /> : null}
                <TextInput value={extraDraft.body} onChangeText={(v) => setExtraDraft({ ...extraDraft, body: v })} multiline textAlignVertical="top" placeholder="Write..." placeholderTextColor={colors.muted} style={styles.editorBody} />
                {extraDraft.kind === 'quote' || extraDraft.kind === 'research' ? <TextInput value={extraDraft.source} onChangeText={(v) => setExtraDraft({ ...extraDraft, source: v })} placeholder="Source / attribution" placeholderTextColor={colors.muted} style={styles.editorLine} /> : null}
              </>
            ) : null}
          </KeyboardAvoidingView>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  topbar: { height: 54, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.line },
  back: { fontFamily: sans, fontSize: 34, lineHeight: 36, color: colors.text, fontWeight: '200' },
  modeButton: { minHeight: 40, justifyContent: 'center', paddingHorizontal: 14 },
  modeText: { fontFamily: sans, fontSize: 16, color: colors.text, fontWeight: '600' },
  draft: { fontFamily: sans, fontSize: 13, color: colors.text, backgroundColor: colors.soft, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 5 },
  content: { paddingHorizontal: 16, paddingBottom: 120 },
  notice: { alignSelf: 'center', fontFamily: sans, fontSize: 9, color: colors.muted, marginTop: 8 },
  mediaRow: { minHeight: 150, flexDirection: 'row', alignItems: 'center', gap: 10, paddingTop: 22 },
  coverBox: { width: 112, height: 112, borderRadius: 8, backgroundColor: '#F5F6F7', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  cover: { width: '100%', height: '100%' },
  bigPlus: { fontFamily: sans, fontSize: 42, color: '#D4D7DA', fontWeight: '200' },
  mediaAction: { backgroundColor: '#F5F6F7', paddingHorizontal: 12, paddingVertical: 9, borderRadius: 5 },
  mediaActionText: { fontFamily: sans, fontSize: 12, color: colors.muted },
  titleRow: { flexDirection: 'row', alignItems: 'center', borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.line },
  titleInput: { flex: 1, fontFamily: sans, fontSize: 23, color: colors.text, minHeight: 62, paddingVertical: 10, fontWeight: '600' },
  counter: { fontFamily: sans, fontSize: 11, color: '#B5B8BC' },
  bodyInput: { fontFamily: sans, fontSize: 18, lineHeight: 29, color: colors.text, minHeight: 330, paddingTop: 20, paddingBottom: 24 },
  extraBlock: { paddingVertical: 16, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line },
  extraHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  extraKind: { fontFamily: sans, fontSize: 9, color: colors.muted, letterSpacing: 0.8 },
  remove: { fontFamily: sans, fontSize: 9, color: colors.muted },
  inlineImage: { width: '100%', aspectRatio: 1.45, borderRadius: 6, marginTop: 10 },
  extraTitle: { fontFamily: serif, fontSize: 20, color: colors.text, marginTop: 10 },
  extraBody: { fontFamily: serif, fontSize: 16, lineHeight: 25, color: colors.text, marginTop: 8 },
  extraSource: { fontFamily: sans, fontSize: 9, color: colors.muted, marginTop: 8 },
  contextToggle: { alignSelf: 'flex-start', backgroundColor: '#F5F6F7', borderRadius: 5, paddingHorizontal: 12, paddingVertical: 9, marginTop: 6 },
  contextToggleText: { fontFamily: sans, fontSize: 12, color: colors.muted },
  tagsInput: { fontFamily: sans, fontSize: 13, color: colors.text, minHeight: 46, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.line, marginTop: 10 },
  toolbar: { minHeight: 58, paddingHorizontal: 16, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line, flexDirection: 'row', alignItems: 'center', gap: 16, backgroundColor: colors.background },
  face: { fontFamily: sans, fontSize: 24, color: colors.muted },
  toolPlus: { width: 32, height: 32, borderRadius: 16, backgroundColor: '#7B8086', alignItems: 'center', justifyContent: 'center' },
  toolPlusText: { color: colors.inverse, fontFamily: sans, fontSize: 20, lineHeight: 21 },
  toolbarSpacer: { flex: 1 },
  publish: { minHeight: 36, backgroundColor: colors.text, borderRadius: 6, paddingHorizontal: 18, alignItems: 'center', justifyContent: 'center' },
  publishDisabled: { opacity: 0.25 },
  publishText: { fontFamily: sans, fontSize: 11, color: colors.inverse, fontWeight: '600' },
  scrim: { flex: 1, backgroundColor: 'rgba(0,0,0,0.16)', alignItems: 'center', justifyContent: 'flex-start', paddingTop: 90 },
  menu: { width: 280, backgroundColor: colors.background, borderRadius: 12, padding: 16 },
  menuTitle: { fontFamily: sans, fontSize: 12, color: colors.muted, marginBottom: 8 },
  menuRow: { minHeight: 62, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  menuRowTitle: { fontFamily: sans, fontSize: 14, color: colors.text, fontWeight: '600' },
  menuRowCopy: { fontFamily: sans, fontSize: 9, color: colors.muted, marginTop: 3 },
  check: { fontFamily: sans, fontSize: 15, color: colors.text },
  scrimBottom: { flex: 1, backgroundColor: 'rgba(0,0,0,0.18)', justifyContent: 'flex-end' },
  toolSheet: { backgroundColor: colors.background, borderTopLeftRadius: 16, borderTopRightRadius: 16, paddingHorizontal: 18, paddingTop: 9, paddingBottom: 34 },
  grabber: { width: 36, height: 4, borderRadius: 2, backgroundColor: '#D7D7D7', alignSelf: 'center' },
  sheetTitle: { fontFamily: sans, fontSize: 15, color: colors.text, fontWeight: '600', marginTop: 18 },
  toolGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 18 },
  toolCell: { width: '30%', minHeight: 76, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.soft, borderRadius: 10 },
  toolCellIcon: { fontFamily: serif, fontSize: 24, color: colors.text },
  toolCellText: { fontFamily: sans, fontSize: 9, color: colors.muted, marginTop: 6 },
  editorScrim: { flex: 1, backgroundColor: 'rgba(0,0,0,0.18)', justifyContent: 'flex-end' },
  editorSheet: { minHeight: '58%', backgroundColor: colors.background, borderTopLeftRadius: 16, borderTopRightRadius: 16, paddingBottom: 26 },
  editorTop: { height: 52, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.line },
  editorCancel: { fontFamily: sans, fontSize: 12, color: colors.muted },
  editorTitle: { fontFamily: sans, fontSize: 14, color: colors.text, fontWeight: '600' },
  editorDone: { fontFamily: sans, fontSize: 12, color: colors.text, fontWeight: '600' },
  editorLine: { marginHorizontal: 16, minHeight: 48, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.line, fontFamily: sans, fontSize: 14, color: colors.text },
  editorBody: { marginHorizontal: 16, minHeight: 200, paddingTop: 16, fontFamily: serif, fontSize: 17, lineHeight: 27, color: colors.text },
  editorPhoto: { margin: 16, width: undefined, height: 210, borderRadius: 8 },
});
