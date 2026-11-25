import { router } from 'expo-router';
import { useMemo, useRef, useState } from 'react';
import {
  Animated,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import { Screen } from '@/components/Screen';
import { MAX_CHILD_POINTS, UNPLACED_POINT_ID, useDepth } from '@/context/DepthContext';
import { suggestNodeNames, suggestPlacements } from '@/lib/mapAssist';
import { colors, sans, serif } from '@/lib/theme';

type Point = { x: number; y: number };

function lineStyle(a: Point, b: Point) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const length = Math.sqrt(dx * dx + dy * dy);
  const angle = Math.atan2(dy, dx);
  return {
    left: (a.x + b.x) / 2 - length / 2,
    top: (a.y + b.y) / 2,
    width: length,
    transform: [{ rotateZ: `${angle}rad` }],
  } as const;
}

function parentOf(point: { parentPointId?: string }) {
  return point.parentPointId ?? 'root';
}

export default function MapScreen() {
  const { width: windowWidth } = useWindowDimensions();
  const {
    mapPoints,
    mapItems,
    pointEdges,
    mapIdentityLabel,
    addMapPoint,
    moveMapItem,
  } = useDepth();
  const [showCreate, setShowCreate] = useState(false);
  const [pointTitle, setPointTitle] = useState('');
  const [showMirror, setShowMirror] = useState(false);
  const [showMoreMirror, setShowMoreMirror] = useState(false);
  const [focusId, setFocusId] = useState<string | null>(null);
  const focus = useRef(new Animated.Value(0)).current;
  const sheetY = useRef(new Animated.Value(28)).current;
  const sheetOpacity = useRef(new Animated.Value(0)).current;

  const topPoints = useMemo(() => mapPoints.filter((point) => parentOf(point) === 'root'), [mapPoints]);
  const unplaced = useMemo(
    () => mapItems.filter((item) => item.pointId === UNPLACED_POINT_ID || item.pointId === 'root').sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [mapItems],
  );
  const unplacedCount = unplaced.length;
  const mirrorItem = unplaced[0];
  const assistText = mirrorItem ? `${mirrorItem.title} ${mirrorItem.body} ${mirrorItem.sourceLabel ?? ''}` : '';
  const placements = useMemo(() => suggestPlacements(assistText, mapPoints, mapItems).slice(0, 3), [assistText, mapItems, mapPoints]);
  const names = useMemo(() => suggestNodeNames(assistText, mapPoints).slice(0, 3), [assistText, mapPoints]);

  const graphWidth = Math.max(280, Math.min(windowWidth - 28, 430));
  const graphHeight = 440;
  const center = { x: graphWidth / 2, y: graphHeight / 2 };

  const positions = useMemo(() => {
    const result: Record<string, Point> = {};
    const radius = Math.min(graphWidth, graphHeight) / 2 - 84;
    topPoints.forEach((point, index) => {
      const angle = -Math.PI / 2 + (index * Math.PI * 2) / Math.max(1, topPoints.length);
      result[point.id] = {
        x: center.x + Math.cos(angle) * radius,
        y: center.y + Math.sin(angle) * radius,
      };
    });
    return result;
  }, [topPoints, graphWidth, graphHeight]);

  async function createPoint() {
    const clean = pointTitle.trim();
    if (!clean || topPoints.length >= MAX_CHILD_POINTS) return;
    const ok = await addMapPoint({ id: `point-${Date.now()}`, title: clean, createdAt: new Date().toISOString(), parentPointId: 'root' });
    if (ok) {
      setPointTitle('');
      setShowCreate(false);
    }
  }

  function enterPoint(id: string) {
    if (focusId) return;
    setFocusId(id);
    focus.setValue(0);
    Animated.timing(focus, { toValue: 1, duration: 180, useNativeDriver: true }).start(() => {
      router.push(`/map-point/${id}`);
      setTimeout(() => {
        focus.setValue(0);
        setFocusId(null);
      }, 220);
    });
  }

  function openMirror() {
    setShowMoreMirror(false);
    setShowMirror(true);
    sheetY.setValue(28);
    sheetOpacity.setValue(0);
    requestAnimationFrame(() => {
      Animated.parallel([
        Animated.spring(sheetY, { toValue: 0, damping: 22, stiffness: 220, mass: 0.9, useNativeDriver: true }),
        Animated.timing(sheetOpacity, { toValue: 1, duration: 180, useNativeDriver: true }),
      ]).start();
    });
  }

  function closeMirror() {
    Animated.parallel([
      Animated.timing(sheetY, { toValue: 22, duration: 150, useNativeDriver: true }),
      Animated.timing(sheetOpacity, { toValue: 0, duration: 140, useNativeDriver: true }),
    ]).start(() => setShowMirror(false));
  }

  async function placeMirrorItem(pointId: string) {
    if (!mirrorItem) return;
    await moveMapItem(mirrorItem.id, pointId);
    closeMirror();
  }

  async function createMirrorPoint(title: string) {
    if (!mirrorItem || topPoints.length >= MAX_CHILD_POINTS) return;
    const id = `point-${Date.now()}`;
    const ok = await addMapPoint({ id, title, createdAt: new Date().toISOString(), parentPointId: 'root' });
    if (!ok) return;
    await moveMapItem(mirrorItem.id, id);
    closeMirror();
  }

  const dimOpacity = focus.interpolate({ inputRange: [0, 1], outputRange: [1, 0.16] });
  const edgeOpacity = focus.interpolate({ inputRange: [0, 1], outputRange: [1, 0.1] });
  const selectedScale = focus.interpolate({ inputRange: [0, 1], outputRange: [1, 1.08] });
  const primary = placements[0];
  const alternatives = placements.slice(1);

  return (
    <Screen scroll={false}>
      <View style={styles.page}>
        <View style={styles.header}>
          <View>
            <Text style={styles.pageTitle}>Map</Text>
            <Text style={styles.pageSub}>A map you shape yourself.</Text>
          </View>
          <View style={styles.headerActions}>
            <Pressable onPress={openMirror} hitSlop={10} style={({ pressed }) => [styles.roundAction, pressed && styles.actionPressed]}>
              <Text style={styles.sparkle}>✦</Text>
            </Pressable>
            <Pressable
              disabled={topPoints.length >= MAX_CHILD_POINTS}
              onPress={() => setShowCreate(true)}
              hitSlop={10}
              style={({ pressed }) => [styles.roundAction, pressed && styles.actionPressed, topPoints.length >= MAX_CHILD_POINTS && styles.disabled]}
            >
              <Text style={styles.plus}>＋</Text>
            </Pressable>
          </View>
        </View>

        <View style={[styles.graphCanvas, { width: graphWidth, height: graphHeight }]}> 
          <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity: focusId ? edgeOpacity : 1 }]}> 
            {topPoints.map((point) => {
              const p = positions[point.id];
              if (!p) return null;
              return <View key={`root-${point.id}`} style={[styles.edge, lineStyle(center, p)]} />;
            })}
            {pointEdges.map((edge) => {
              const a = positions[edge.fromPointId];
              const b = positions[edge.toPointId];
              if (!a || !b) return null;
              return <View key={edge.id} style={[styles.edgeStrong, lineStyle(a, b)]} />;
            })}
          </Animated.View>

          <Animated.View style={[styles.rootWrap, { left: center.x - 42, top: center.y - 42 }, focusId ? { opacity: dimOpacity } : null]} pointerEvents="none">
            <View style={styles.rootNode} accessibilityLabel={`${mapIdentityLabel}, center of your Map`}>
              <Text numberOfLines={1} style={styles.rootTitle}>{mapIdentityLabel}</Text>
            </View>
          </Animated.View>

          {topPoints.map((point) => {
            const p = positions[point.id];
            if (!p) return null;
            const itemCount = mapItems.filter((item) => item.pointId === point.id).length;
            const childCount = mapPoints.filter((candidate) => parentOf(candidate) === point.id).length;
            return (
              <Animated.View
                key={point.id}
                style={[
                  styles.nodeWrap,
                  { left: p.x - 41, top: p.y - 41 },
                  focusId === point.id ? { transform: [{ scale: selectedScale }] } : focusId ? { opacity: dimOpacity } : null,
                ]}
              >
                <Pressable onPress={() => enterPoint(point.id)} style={({ pressed }) => [styles.node, pressed && styles.nodePressed]} accessibilityLabel={`Enter ${point.title}`}>
                  <Text numberOfLines={2} style={styles.nodeTitle}>{point.title}</Text>
                  {(itemCount || childCount) ? <Text style={styles.nodeMeta}>{itemCount + childCount}</Text> : null}
                </Pressable>
              </Animated.View>
            );
          })}
        </View>

        {topPoints.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>Start with one distinction.</Text>
            <Text style={styles.emptyCopy}>Create a place only when it means something to you. Depth won’t invent one first.</Text>
            <Pressable onPress={() => setShowCreate(true)} style={({ pressed }) => [styles.emptyAction, pressed && styles.actionPressed]}>
              <Text style={styles.emptyActionText}>Create a place</Text>
            </Pressable>
          </View>
        ) : null}

        {unplacedCount > 0 ? (
          <View style={styles.trayRow}>
            <Pressable onPress={() => router.push('/unplaced')} style={({ pressed }) => [styles.unplacedPill, pressed && styles.actionPressed]}>
              <View style={styles.waitingDot} />
              <Text style={styles.unplacedText}>Unplaced</Text>
              <Text style={styles.unplacedCount}>{unplacedCount}</Text>
            </Pressable>
            <Pressable onPress={openMirror} style={({ pressed }) => [styles.mirrorPill, pressed && styles.actionPressed]}>
              <Text style={styles.mirrorPillMark}>✦</Text>
              <Text style={styles.mirrorPillText}>Mirror</Text>
            </Pressable>
          </View>
        ) : null}
      </View>

      <Modal visible={showCreate} transparent animationType="fade" onRequestClose={() => setShowCreate(false)}>
        <Pressable style={styles.modalBackdrop} onPress={() => setShowCreate(false)}>
          <Pressable style={styles.createSheet} onPress={() => {}}>
            <View style={styles.grabber} />
            <Text style={styles.sheetEyebrow}>NEW PLACE</Text>
            <Text style={styles.sheetHeading}>Name what matters.</Text>
            <TextInput
              value={pointTitle}
              onChangeText={setPointTitle}
              autoFocus
              placeholder="e.g. Home, Desire, Anger"
              placeholderTextColor={colors.tertiary}
              style={styles.createInput}
              returnKeyType="done"
              onSubmitEditing={createPoint}
            />
            <Pressable disabled={!pointTitle.trim()} onPress={createPoint} style={({ pressed }) => [styles.primaryButton, !pointTitle.trim() && styles.primaryDisabled, pressed && styles.primaryPressed]}>
              <Text style={styles.primaryButtonText}>Create place</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>

      <Modal visible={showMirror} transparent animationType="none" onRequestClose={closeMirror}>
        <View style={styles.modalBackdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={closeMirror} />
          <Animated.View style={[styles.mirrorSheet, { opacity: sheetOpacity, transform: [{ translateY: sheetY }] }]}> 
            <View style={styles.grabber} />
            <View style={styles.mirrorHeader}>
              <View>
                <Text style={styles.sheetEyebrow}>MIRROR</Text>
                <Text style={styles.mirrorTitle}>{mirrorItem ? 'A place may be forming.' : 'Nothing is waiting.'}</Text>
              </View>
              <Pressable onPress={closeMirror} hitSlop={10} style={styles.closeCircle}><Text style={styles.closeMark}>×</Text></Pressable>
            </View>

            {!mirrorItem ? (
              <View style={styles.mirrorEmpty}>
                <Text style={styles.mirrorEmptyCopy}>When you carry something without choosing a place, it can wait here until you’re ready.</Text>
                <Pressable onPress={closeMirror} style={styles.secondaryButton}><Text style={styles.secondaryButtonText}>Back to Map</Text></Pressable>
              </View>
            ) : (
              <>
                <View style={styles.memoryPreview}>
                  <Text numberOfLines={1} style={styles.previewSource}>{mirrorItem.sourceLabel || 'UNPLACED'}</Text>
                  <Text numberOfLines={2} style={styles.previewTitle}>{mirrorItem.title}</Text>
                  <Text numberOfLines={3} style={styles.previewBody}>{mirrorItem.body}</Text>
                </View>

                {primary ? (
                  <View style={styles.primarySuggestion}>
                    <Text style={styles.suggestionLabel}>THIS FEELS CLOSE TO</Text>
                    <View style={styles.suggestionRow}>
                      <View style={styles.suggestionDot} />
                      <View style={styles.suggestionCopy}>
                        <Text style={styles.suggestionTitle}>{primary.title}</Text>
                        <Text style={styles.suggestionReason}>{primary.reason.replace('Similar words appear in ', '').replace(' and things you already keep there.', ' already holds related material.')}</Text>
                      </View>
                    </View>
                    <Pressable onPress={() => placeMirrorItem(primary.pointId)} style={({ pressed }) => [styles.primaryButton, pressed && styles.primaryPressed]}>
                      <Text style={styles.primaryButtonText}>Place in {primary.title}</Text>
                    </Pressable>
                  </View>
                ) : (
                  <View style={styles.primarySuggestion}>
                    <Text style={styles.suggestionLabel}>NO OBVIOUS PLACE</Text>
                    <Text style={styles.noMatch}>That may mean the thought is new, or simply that your Map has not named it yet.</Text>
                  </View>
                )}

                {(alternatives.length || names.length) ? (
                  <Pressable onPress={() => setShowMoreMirror((value) => !value)} style={({ pressed }) => [styles.moreMirror, pressed && styles.actionPressed]}>
                    <Text style={styles.moreMirrorText}>{showMoreMirror ? 'Fewer possibilities' : 'Other possibilities'}</Text>
                    <Text style={styles.moreMirrorArrow}>{showMoreMirror ? '⌃' : '⌄'}</Text>
                  </Pressable>
                ) : null}

                {showMoreMirror ? (
                  <View style={styles.moreArea}>
                    {alternatives.length ? (
                      <View style={styles.chipWrap}>
                        {alternatives.map((item) => (
                          <Pressable key={item.pointId} onPress={() => placeMirrorItem(item.pointId)} style={({ pressed }) => [styles.choiceChip, pressed && styles.choiceChipPressed]}>
                            <Text style={styles.choiceChipText}>{item.title}</Text>
                          </Pressable>
                        ))}
                      </View>
                    ) : null}
                    {names.length && topPoints.length < MAX_CHILD_POINTS ? (
                      <View style={styles.newNames}>
                        <Text style={styles.suggestionLabel}>OR NAME A NEW PLACE</Text>
                        <View style={styles.chipWrap}>
                          {names.map((name) => (
                            <Pressable key={name} onPress={() => createMirrorPoint(name)} style={({ pressed }) => [styles.choiceChip, styles.newChoiceChip, pressed && styles.choiceChipPressed]}>
                              <Text style={styles.choiceChipText}>＋ {name}</Text>
                            </Pressable>
                          ))}
                        </View>
                      </View>
                    ) : null}
                  </View>
                ) : null}

                <View style={styles.mirrorFooterActions}>
                  <Pressable onPress={() => { closeMirror(); setTimeout(() => router.push({ pathname: '/place-item', params: { itemId: mirrorItem.id } }), 170); }} style={({ pressed }) => [styles.textAction, pressed && styles.actionPressed]}>
                    <Text style={styles.textActionText}>Choose myself</Text>
                  </Pressable>
                  <Pressable onPress={closeMirror} style={({ pressed }) => [styles.textAction, pressed && styles.actionPressed]}>
                    <Text style={styles.textActionMuted}>Later</Text>
                  </Pressable>
                </View>
              </>
            )}
          </Animated.View>
        </View>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, paddingHorizontal: 14, paddingTop: 8, paddingBottom: 86 },
  header: { minHeight: 58, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  pageTitle: { fontFamily: serif, fontSize: 31, lineHeight: 36, color: colors.text },
  pageSub: { fontFamily: sans, fontSize: 10.5, color: colors.muted, marginTop: 2 },
  headerActions: { flexDirection: 'row', gap: 9 },
  roundAction: { width: 38, height: 38, borderRadius: 19, backgroundColor: colors.soft, alignItems: 'center', justifyContent: 'center' },
  sparkle: { fontFamily: sans, fontSize: 13, color: colors.text },
  plus: { fontFamily: sans, fontSize: 23, lineHeight: 25, color: colors.text, fontWeight: '300' },
  actionPressed: { opacity: 0.58, transform: [{ scale: 0.98 }] },
  disabled: { opacity: 0.28 },
  graphCanvas: { marginTop: 10, alignSelf: 'center', position: 'relative', overflow: 'hidden', borderRadius: 30, backgroundColor: colors.canvas },
  edge: { position: 'absolute', height: 1, backgroundColor: '#DCDCE0' },
  edgeStrong: { position: 'absolute', height: 1.2, backgroundColor: '#A7A7AC' },
  rootWrap: { position: 'absolute', width: 84, height: 84 },
  rootNode: { width: 84, height: 84, borderRadius: 42, backgroundColor: colors.text, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 10, shadowColor: '#000', shadowOpacity: 0.14, shadowRadius: 16, shadowOffset: { width: 0, height: 8 }, elevation: 5 },
  rootTitle: { fontFamily: serif, fontSize: 20, color: colors.inverse, textAlign: 'center' },
  nodeWrap: { position: 'absolute', width: 82, height: 82 },
  node: { width: 82, height: 82, borderRadius: 41, backgroundColor: colors.background, paddingHorizontal: 8, justifyContent: 'center', alignItems: 'center', shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 12, shadowOffset: { width: 0, height: 6 }, elevation: 3 },
  nodePressed: { backgroundColor: colors.softStrong, transform: [{ scale: 0.97 }] },
  nodeTitle: { fontFamily: serif, fontSize: 13.5, lineHeight: 17, color: colors.text, textAlign: 'center' },
  nodeMeta: { fontFamily: sans, fontSize: 8, color: colors.tertiary, marginTop: 5 },
  emptyCard: { marginTop: 14, borderRadius: 22, backgroundColor: colors.soft, padding: 18 },
  emptyTitle: { fontFamily: serif, fontSize: 21, lineHeight: 26, color: colors.text },
  emptyCopy: { fontFamily: sans, fontSize: 11.5, lineHeight: 18, color: colors.muted, marginTop: 7, maxWidth: 330 },
  emptyAction: { alignSelf: 'flex-start', minHeight: 36, borderRadius: 18, backgroundColor: colors.text, justifyContent: 'center', paddingHorizontal: 14, marginTop: 15 },
  emptyActionText: { fontFamily: sans, fontSize: 10.5, color: colors.inverse, fontWeight: '600' },
  trayRow: { marginTop: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  unplacedPill: { flex: 1, minHeight: 48, borderRadius: 24, backgroundColor: colors.soft, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 15, gap: 9 },
  waitingDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.text },
  unplacedText: { fontFamily: sans, fontSize: 11.5, color: colors.text, fontWeight: '600' },
  unplacedCount: { marginLeft: 'auto', minWidth: 24, height: 24, borderRadius: 12, backgroundColor: colors.background, textAlign: 'center', textAlignVertical: 'center', paddingTop: 4, fontFamily: sans, fontSize: 9.5, color: colors.muted },
  mirrorPill: { minHeight: 48, borderRadius: 24, backgroundColor: colors.text, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 17, gap: 7 },
  mirrorPillMark: { fontFamily: sans, fontSize: 11, color: colors.inverse },
  mirrorPillText: { fontFamily: sans, fontSize: 11, color: colors.inverse, fontWeight: '600' },
  modalBackdrop: { flex: 1, backgroundColor: colors.overlay, justifyContent: 'flex-end' },
  createSheet: { backgroundColor: colors.background, borderTopLeftRadius: 30, borderTopRightRadius: 30, paddingHorizontal: 18, paddingTop: 10, paddingBottom: 32 },
  mirrorSheet: { backgroundColor: colors.background, borderTopLeftRadius: 30, borderTopRightRadius: 30, paddingHorizontal: 18, paddingTop: 9, paddingBottom: 28, maxHeight: '86%' },
  grabber: { width: 36, height: 4, borderRadius: 2, backgroundColor: '#D6D6DA', alignSelf: 'center', marginBottom: 18 },
  sheetEyebrow: { fontFamily: sans, fontSize: 8.5, letterSpacing: 1.3, color: colors.tertiary },
  sheetHeading: { fontFamily: serif, fontSize: 27, lineHeight: 33, color: colors.text, marginTop: 6 },
  createInput: { marginTop: 20, minHeight: 54, borderRadius: 17, backgroundColor: colors.soft, paddingHorizontal: 15, fontFamily: sans, fontSize: 16, color: colors.text },
  primaryButton: { marginTop: 14, minHeight: 50, borderRadius: 25, backgroundColor: colors.text, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 18 },
  primaryDisabled: { opacity: 0.26 },
  primaryPressed: { transform: [{ scale: 0.985 }], opacity: 0.86 },
  primaryButtonText: { fontFamily: sans, fontSize: 12, color: colors.inverse, fontWeight: '600' },
  mirrorHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  mirrorTitle: { fontFamily: serif, fontSize: 27, lineHeight: 32, color: colors.text, marginTop: 5, maxWidth: 290 },
  closeCircle: { width: 34, height: 34, borderRadius: 17, backgroundColor: colors.soft, alignItems: 'center', justifyContent: 'center' },
  closeMark: { fontFamily: sans, fontSize: 20, color: colors.text, fontWeight: '300', marginTop: -1 },
  mirrorEmpty: { paddingTop: 24 },
  mirrorEmptyCopy: { fontFamily: sans, fontSize: 13, lineHeight: 20, color: colors.muted, maxWidth: 330 },
  secondaryButton: { marginTop: 18, minHeight: 46, borderRadius: 23, backgroundColor: colors.soft, alignItems: 'center', justifyContent: 'center' },
  secondaryButtonText: { fontFamily: sans, fontSize: 11.5, color: colors.text, fontWeight: '600' },
  memoryPreview: { marginTop: 20, borderRadius: 20, backgroundColor: colors.soft, padding: 16 },
  previewSource: { fontFamily: sans, fontSize: 8.5, color: colors.tertiary, textTransform: 'uppercase', letterSpacing: 0.7 },
  previewTitle: { fontFamily: serif, fontSize: 18.5, lineHeight: 24, color: colors.text, marginTop: 6 },
  previewBody: { fontFamily: sans, fontSize: 11.5, lineHeight: 18, color: colors.muted, marginTop: 5 },
  primarySuggestion: { marginTop: 18 },
  suggestionLabel: { fontFamily: sans, fontSize: 8.5, letterSpacing: 1.1, color: colors.tertiary },
  suggestionRow: { marginTop: 11, borderRadius: 18, backgroundColor: colors.canvas, padding: 14, flexDirection: 'row', gap: 12, alignItems: 'center' },
  suggestionDot: { width: 12, height: 12, borderRadius: 6, backgroundColor: colors.text },
  suggestionCopy: { flex: 1 },
  suggestionTitle: { fontFamily: serif, fontSize: 20, color: colors.text },
  suggestionReason: { fontFamily: sans, fontSize: 10.5, lineHeight: 16, color: colors.muted, marginTop: 4 },
  noMatch: { fontFamily: sans, fontSize: 12, lineHeight: 19, color: colors.muted, marginTop: 9 },
  moreMirror: { minHeight: 44, marginTop: 8, borderRadius: 16, paddingHorizontal: 4, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  moreMirrorText: { fontFamily: sans, fontSize: 11, color: colors.text, fontWeight: '600' },
  moreMirrorArrow: { fontFamily: sans, fontSize: 14, color: colors.tertiary },
  moreArea: { marginTop: 2 },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  choiceChip: { minHeight: 38, borderRadius: 19, backgroundColor: colors.soft, paddingHorizontal: 14, justifyContent: 'center' },
  newChoiceChip: { backgroundColor: colors.canvas },
  choiceChipPressed: { backgroundColor: colors.softStrong },
  choiceChipText: { fontFamily: sans, fontSize: 10.5, color: colors.text },
  newNames: { marginTop: 16 },
  mirrorFooterActions: { marginTop: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  textAction: { minHeight: 42, justifyContent: 'center', paddingHorizontal: 2 },
  textActionText: { fontFamily: sans, fontSize: 11, color: colors.text, fontWeight: '600' },
  textActionMuted: { fontFamily: sans, fontSize: 11, color: colors.muted },
});
