import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MAX_CHILD_POINTS, UNPLACED_POINT_ID, useDepth } from '@/context/DepthContext';
import { seedComments } from '@/lib/comments';
import { seedPaths } from '@/lib/paths';
import { colors, sans, serif } from '@/lib/theme';
import { MapItem, MapPoint } from '@/types';

type CarryType = 'path' | 'block' | 'comment';

type CarryPayload = {
  title: string;
  body: string;
  origin: 'mine' | 'encountered' | 'source';
  sourceLabel?: string;
  imageUri?: string;
};

function parentOf(point: MapPoint) {
  return point.parentPointId ?? 'root';
}

export default function CarryScreen() {
  const params = useLocalSearchParams<{ pathId: string; itemType: CarryType; itemId: string }>();
  const { createdPaths, comments, mapItems, mapPoints, addMapItem, addMapPoint } = useDepth();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();

  const [currentPointId, setCurrentPointId] = useState('root');
  const [creatingPoint, setCreatingPoint] = useState(false);
  const [newPoint, setNewPoint] = useState('');
  const [savedLabel, setSavedLabel] = useState<string | null>(null);

  const sheetY = useRef(new Animated.Value(34)).current;
  const sheetOpacity = useRef(new Animated.Value(0)).current;
  const contentOpacity = useRef(new Animated.Value(1)).current;
  const contentX = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(sheetY, { toValue: 0, useNativeDriver: true, damping: 20, stiffness: 240, mass: 0.75 }),
      Animated.timing(sheetOpacity, { toValue: 1, duration: 180, useNativeDriver: true }),
    ]).start();
  }, [sheetOpacity, sheetY]);

  const path = [...createdPaths, ...seedPaths].find((p) => p.id === params.pathId);

  const payload = useMemo<CarryPayload | null>(() => {
    if (!path) return null;

    if (params.itemType === 'path') {
      const first = path.blocks.find((b) => b.body.trim());
      return {
        title: path.title,
        body: path.intro || first?.body || 'A Path carried from Depth.',
        origin: createdPaths.some((item) => item.id === path.id) || path.creator === 'You' ? 'mine' : 'encountered',
        sourceLabel: `${path.creator} · Path`,
        imageUri: path.coverImageUri,
      };
    }

    if (params.itemType === 'block') {
      const block = path.blocks.find((b) => b.id === params.itemId);
      if (!block) return null;
      return {
        title: block.title || path.title,
        body: block.kind === 'image' ? (block.caption || `Photo from ${path.title}`) : block.body,
        origin:
          block.kind === 'research' || block.kind === 'quote'
            ? 'source'
            : createdPaths.some((item) => item.id === path.id) || path.creator === 'You'
              ? 'mine'
              : 'encountered',
        sourceLabel: block.source || `${path.creator} · ${path.title}`,
        imageUri: block.imageUri,
      };
    }

    const comment = [...seedComments, ...comments].find((c) => c.id === params.itemId);
    if (!comment) return null;
    return {
      title: `${comment.kind} at ${path.title}`,
      body: comment.body,
      origin: comment.author === 'You' ? 'mine' : 'encountered',
      sourceLabel: `${comment.author} · comment on ${path.title}`,
    };
  }, [comments, createdPaths, params.itemId, params.itemType, path]);

  const currentPoint = currentPointId === 'root' ? null : mapPoints.find((point) => point.id === currentPointId);
  const children = useMemo(() => mapPoints.filter((point) => parentOf(point) === currentPointId), [currentPointId, mapPoints]);
  const parentId = currentPoint ? parentOf(currentPoint) : null;
  const currentPath = useMemo(() => {
    const trail: MapPoint[] = [];
    let cursor = currentPoint;
    const guard = new Set<string>();
    while (cursor && !guard.has(cursor.id)) {
      guard.add(cursor.id);
      trail.unshift(cursor);
      const parent = parentOf(cursor);
      if (parent === 'root') break;
      cursor = mapPoints.find((point) => point.id === parent);
    }
    return trail;
  }, [currentPoint, mapPoints]);

  const itemCountAt = (pointId: string) => mapItems.filter((item) => item.pointId === pointId).length;

  function close() {
    Animated.parallel([
      Animated.timing(sheetY, { toValue: 24, duration: 150, useNativeDriver: true }),
      Animated.timing(sheetOpacity, { toValue: 0, duration: 140, useNativeDriver: true }),
    ]).start(() => router.back());
  }

  function moveTo(pointId: string, direction: 1 | -1 = 1) {
    setCreatingPoint(false);
    Animated.parallel([
      Animated.timing(contentOpacity, { toValue: 0, duration: 85, useNativeDriver: true }),
      Animated.timing(contentX, { toValue: -12 * direction, duration: 85, useNativeDriver: true }),
    ]).start(() => {
      setCurrentPointId(pointId);
      contentX.setValue(12 * direction);
      Animated.parallel([
        Animated.timing(contentOpacity, { toValue: 1, duration: 145, useNativeDriver: true }),
        Animated.spring(contentX, { toValue: 0, useNativeDriver: true, damping: 19, stiffness: 260 }),
      ]).start();
    });
  }

  async function makePoint() {
    const clean = newPoint.trim();
    if (!clean || children.length >= MAX_CHILD_POINTS) return;
    const id = `point-${Date.now()}`;
    const ok = await addMapPoint({ id, title: clean, createdAt: new Date().toISOString(), parentPointId: currentPointId });
    if (ok) {
      setNewPoint('');
      setCreatingPoint(false);
      moveTo(id, 1);
    }
  }

  async function saveTo(pointId: string, label: string) {
    if (savedLabel || !payload || !path) return;
    const item: MapItem = {
      id: `map-${Date.now()}`,
      pointId,
      title: payload.title,
      body: payload.body,
      origin: payload.origin,
      sourceLabel: payload.sourceLabel,
      sourcePathId: path.id,
      createdAt: new Date().toISOString(),
    };
    await addMapItem(item);
    setSavedLabel(label);
    setTimeout(close, 560);
  }

  if (!path || !payload) {
    return (
      <View style={styles.fallback}>
        <Pressable onPress={() => router.back()}><Text style={styles.fallbackText}>Close</Text></Pressable>
      </View>
    );
  }

  const maxSheetHeight = Math.min(height * 0.78, 690);
  const atRoot = currentPointId === 'root';

  return (
    <View style={styles.root}>
      <Pressable style={styles.backdrop} onPress={close} accessibilityLabel="Close carry sheet" />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} pointerEvents="box-none" style={styles.keyboard}>
        <Animated.View
          style={[
            styles.sheet,
            {
              maxHeight: maxSheetHeight,
              paddingBottom: Math.max(insets.bottom, 12),
              opacity: sheetOpacity,
              transform: [{ translateY: sheetY }],
            },
          ]}
        >
          <View style={styles.grabber} />
          <View style={styles.topRow}>
            {!atRoot ? (
              <Pressable onPress={() => moveTo(parentId ?? 'root', -1)} hitSlop={12} style={styles.topAction}>
                <Text style={styles.backText}>‹</Text>
              </Pressable>
            ) : <View style={styles.topAction} />}
            <Text style={styles.sheetTitle}>Carry</Text>
            <Pressable onPress={close} hitSlop={12} style={styles.topAction}><Text style={styles.closeText}>×</Text></Pressable>
          </View>

          <View style={styles.preview}>
            {payload.imageUri ? (
              <Image source={{ uri: payload.imageUri }} style={styles.previewImage} resizeMode="cover" />
            ) : (
              <View style={styles.previewMark}><Text style={styles.previewMarkText}>◇</Text></View>
            )}
            <View style={styles.previewCopy}>
              <Text numberOfLines={1} style={styles.previewMeta}>{payload.sourceLabel ?? 'Depth'}</Text>
              <Text numberOfLines={1} style={styles.previewTitle}>{payload.title}</Text>
              <Text numberOfLines={2} style={styles.previewBody}>{payload.body}</Text>
            </View>
          </View>

          <Animated.View style={{ opacity: contentOpacity, transform: [{ translateX: contentX }], flexShrink: 1 }}>
            <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
              <View style={styles.placeHeader}>
                <Text style={styles.question}>Where does this belong?</Text>
                {!atRoot ? <Text numberOfLines={1} style={styles.locationLine}>{currentPath.map((point) => point.title).join('  /  ')}</Text> : null}
              </View>

              {!atRoot ? (
                <Pressable disabled={Boolean(savedLabel)} onPress={() => saveTo(currentPointId, currentPoint?.title ?? 'Map')} style={[styles.primary, savedLabel && styles.primarySaved]}>
                  <View style={styles.primaryCopy}>
                    <Text style={[styles.primaryTitle, savedLabel && styles.primaryTextSaved]}>{savedLabel ? `Added to ${savedLabel}` : `Add to ${currentPoint?.title}`}</Text>
                    {!savedLabel ? <Text style={styles.primarySub}>Keep it here</Text> : null}
                  </View>
                  <View style={[styles.primaryMark, savedLabel && styles.primaryMarkSaved]}><Text style={[styles.primaryMarkText, savedLabel && styles.primaryMarkTextSaved]}>{savedLabel ? '✓' : '＋'}</Text></View>
                </Pressable>
              ) : null}

              {children.length ? (
                <View style={styles.destinationSection}>
                  {!atRoot ? <Text style={styles.sectionLabel}>GO DEEPER</Text> : null}
                  <View style={styles.destinationList}>
                    {children.map((child, index) => {
                      const count = itemCountAt(child.id);
                      return (
                        <Pressable
                          key={child.id}
                          onPress={() => moveTo(child.id, 1)}
                          style={({ pressed }) => [styles.destinationRow, index > 0 && styles.destinationDivider, pressed && styles.rowPressed]}
                        >
                          <View style={styles.nodeDot} />
                          <View style={styles.destinationCopy}>
                            <Text style={styles.destinationTitle}>{child.title}</Text>
                            <Text style={styles.destinationMeta}>{count ? `${count} kept here` : 'Open this place'}</Text>
                          </View>
                          <Text style={styles.chevron}>›</Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>
              ) : !atRoot ? <Text style={styles.emptyNote}>Nothing is inside {currentPoint?.title} yet.</Text> : null}

              {atRoot ? (
                <Pressable disabled={Boolean(savedLabel)} onPress={() => saveTo(UNPLACED_POINT_ID, 'Unplaced')} style={({ pressed }) => [styles.unplacedAction, pressed && styles.rowPressed]}>
                  <View style={styles.unplacedIcon}><Text style={styles.unplacedIconText}>?</Text></View>
                  <View style={styles.unplacedCopy}>
                    <Text style={styles.unplacedTitle}>{savedLabel ? 'Kept for later' : 'Not sure yet'}</Text>
                    <Text style={styles.unplacedSub}>Keep it unplaced. Mirror can help when you are ready.</Text>
                  </View>
                  {!savedLabel ? <Text style={styles.chevron}>›</Text> : <Text style={styles.check}>✓</Text>}
                </Pressable>
              ) : null}

              {children.length < MAX_CHILD_POINTS ? (
                <Pressable onPress={() => setCreatingPoint((value) => !value)} style={({ pressed }) => [styles.newPlaceRow, pressed && styles.rowPressed]}>
                  <Text style={styles.newPlacePlus}>＋</Text>
                  <Text style={styles.newPlaceText}>{atRoot ? 'Create a new place' : `New place inside ${currentPoint?.title}`}</Text>
                </Pressable>
              ) : null}

              {creatingPoint ? (
                <View style={styles.newPlaceEditor}>
                  <TextInput
                    value={newPoint}
                    onChangeText={setNewPoint}
                    autoFocus
                    returnKeyType="done"
                    onSubmitEditing={makePoint}
                    placeholder="Name this place"
                    placeholderTextColor="#A3A3A3"
                    style={styles.newPlaceInput}
                  />
                  <Pressable disabled={!newPoint.trim()} onPress={makePoint} style={[styles.createButton, !newPoint.trim() && styles.createButtonDisabled]}>
                    <Text style={styles.createButtonText}>Create</Text>
                  </Pressable>
                </View>
              ) : null}
            </ScrollView>
          </Animated.View>
        </Animated.View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: 'transparent', justifyContent: 'flex-end' },
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(0,0,0,0.28)' },
  keyboard: { flex: 1, justifyContent: 'flex-end' },
  sheet: { backgroundColor: '#FFF', borderTopLeftRadius: 24, borderTopRightRadius: 24, overflow: 'hidden', shadowColor: '#000', shadowOffset: { width: 0, height: -6 }, shadowOpacity: 0.08, shadowRadius: 18, elevation: 18 },
  grabber: { alignSelf: 'center', width: 36, height: 4, borderRadius: 2, backgroundColor: '#D8D8D8', marginTop: 9, marginBottom: 3 },
  topRow: { height: 50, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  topAction: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  backText: { fontFamily: sans, fontSize: 31, lineHeight: 34, color: colors.text, fontWeight: '300' },
  closeText: { fontFamily: sans, fontSize: 27, lineHeight: 29, color: colors.text, fontWeight: '300' },
  sheetTitle: { fontFamily: sans, fontSize: 14, color: colors.text, fontWeight: '600' },
  preview: { marginHorizontal: 16, paddingVertical: 13, borderTopWidth: StyleSheet.hairlineWidth, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.line, flexDirection: 'row', alignItems: 'center', gap: 12 },
  previewImage: { width: 48, height: 48, borderRadius: 7, backgroundColor: colors.soft },
  previewMark: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.soft, alignItems: 'center', justifyContent: 'center' },
  previewMarkText: { fontFamily: serif, fontSize: 20, color: colors.text },
  previewCopy: { flex: 1, minWidth: 0 },
  previewMeta: { fontFamily: sans, fontSize: 8.5, letterSpacing: 0.2, color: colors.muted },
  previewTitle: { fontFamily: serif, fontSize: 17, color: colors.text, marginTop: 3 },
  previewBody: { fontFamily: serif, fontSize: 12.5, lineHeight: 18, color: colors.muted, marginTop: 3 },
  scrollContent: { paddingHorizontal: 16, paddingTop: 20, paddingBottom: 10 },
  placeHeader: { marginBottom: 14 },
  question: { fontFamily: serif, fontSize: 25, lineHeight: 31, color: colors.text },
  locationLine: { fontFamily: sans, fontSize: 9, color: colors.muted, marginTop: 6 },
  primary: { backgroundColor: colors.text, minHeight: 66, borderRadius: 14, paddingHorizontal: 17, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 },
  primarySaved: { backgroundColor: colors.soft, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line },
  primaryCopy: { flex: 1 },
  primaryTitle: { fontFamily: sans, fontSize: 13, color: colors.inverse, fontWeight: '600' },
  primarySub: { fontFamily: sans, fontSize: 9, color: '#BDBDBD', marginTop: 4 },
  primaryTextSaved: { color: colors.text },
  primaryMark: { width: 31, height: 31, borderRadius: 15.5, backgroundColor: colors.inverse, alignItems: 'center', justifyContent: 'center' },
  primaryMarkSaved: { backgroundColor: colors.text },
  primaryMarkText: { fontFamily: sans, fontSize: 17, color: colors.text, lineHeight: 19, fontWeight: '300' },
  primaryMarkTextSaved: { color: colors.inverse },
  destinationSection: { marginTop: 1 },
  sectionLabel: { fontFamily: sans, fontSize: 8, letterSpacing: 1.1, color: colors.muted, marginBottom: 7 },
  destinationList: { borderTopWidth: StyleSheet.hairlineWidth, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.line },
  destinationRow: { minHeight: 60, flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 9 },
  destinationDivider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line },
  rowPressed: { opacity: 0.52 },
  nodeDot: { width: 10, height: 10, borderRadius: 5, borderWidth: 1, borderColor: colors.text },
  destinationCopy: { flex: 1 },
  destinationTitle: { fontFamily: serif, fontSize: 17, color: colors.text },
  destinationMeta: { fontFamily: sans, fontSize: 8.5, color: colors.muted, marginTop: 3 },
  chevron: { fontFamily: sans, fontSize: 25, lineHeight: 28, color: '#9B9B9B', fontWeight: '300' },
  emptyNote: { fontFamily: serif, fontSize: 13.5, lineHeight: 21, color: colors.muted, marginVertical: 8 },
  unplacedAction: { minHeight: 66, flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 16, borderTopWidth: StyleSheet.hairlineWidth, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.line, paddingVertical: 11 },
  unplacedIcon: { width: 34, height: 34, borderRadius: 17, backgroundColor: colors.soft, alignItems: 'center', justifyContent: 'center' },
  unplacedIconText: { fontFamily: serif, fontSize: 16, color: colors.text },
  unplacedCopy: { flex: 1 },
  unplacedTitle: { fontFamily: sans, fontSize: 11.5, color: colors.text, fontWeight: '600' },
  unplacedSub: { fontFamily: sans, fontSize: 9, lineHeight: 14, color: colors.muted, marginTop: 3 },
  check: { fontFamily: sans, fontSize: 15, color: colors.text },
  newPlaceRow: { minHeight: 54, flexDirection: 'row', alignItems: 'center', gap: 9, marginTop: 6 },
  newPlacePlus: { width: 20, fontFamily: sans, fontSize: 19, color: colors.text, fontWeight: '300' },
  newPlaceText: { fontFamily: sans, fontSize: 10.5, color: colors.text },
  newPlaceEditor: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingBottom: 6 },
  newPlaceInput: { flex: 1, minHeight: 46, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.text, fontFamily: serif, fontSize: 17, color: colors.text, paddingVertical: 6 },
  createButton: { minHeight: 40, borderRadius: 10, backgroundColor: colors.text, paddingHorizontal: 15, alignItems: 'center', justifyContent: 'center' },
  createButtonDisabled: { opacity: 0.28 },
  createButtonText: { fontFamily: sans, fontSize: 10, color: colors.inverse, fontWeight: '600' },
  fallback: { flex: 1, backgroundColor: 'rgba(0,0,0,0.28)', justifyContent: 'flex-end', padding: 20 },
  fallbackText: { fontFamily: sans, fontSize: 12, color: '#FFF' },
});
