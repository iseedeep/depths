import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { Screen } from '@/components/Screen';
import { MAX_CHILD_POINTS, MAX_POINT_CONNECTIONS, useDepth } from '@/context/DepthContext';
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

export default function MapPointScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { width: windowWidth } = useWindowDimensions();
  const {
    mapPoints,
    mapItems,
    pointEdges,
    mapIdentityLabel,
    addMapPoint,
    addPointEdge,
    renameIdentity,
    removeMapPoint,
  } = useDepth();

  const isRoot = id === 'root';
  const point = mapPoints.find((p) => p.id === id);
  const title = isRoot ? mapIdentityLabel : point?.title;
  const currentParentId = isRoot ? null : point ? parentOf(point) : null;
  const parentTitle = currentParentId === 'root'
    ? mapIdentityLabel
    : mapPoints.find((candidate) => candidate.id === currentParentId)?.title;

  const children = useMemo(
    () => mapPoints.filter((candidate) => parentOf(candidate) === id),
    [mapPoints, id],
  );
  const scopeItems = useMemo(() => mapItems.filter((item) => item.pointId === id), [mapItems, id]);

  const [addingChild, setAddingChild] = useState(false);
  const [childTitle, setChildTitle] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const [editingIdentity, setEditingIdentity] = useState(false);
  const [identityDraft, setIdentityDraft] = useState(mapIdentityLabel);
  const [connecting, setConnecting] = useState(false);
  const [target, setTarget] = useState('');
  const [linkLabel, setLinkLabel] = useState('connects with');
  const [message, setMessage] = useState('');
  const [focusId, setFocusId] = useState<string | null>(null);

  const enter = useRef(new Animated.Value(0)).current;
  const focus = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    enter.setValue(0);
    Animated.spring(enter, { toValue: 1, useNativeDriver: true, speed: 20, bounciness: 2 }).start();
  }, [id, enter]);

  const connections = useMemo(() => {
    if (isRoot) return [];
    return pointEdges
      .filter((edge) => edge.fromPointId === id || edge.toPointId === id)
      .map((edge) => {
        const otherId = edge.fromPointId === id ? edge.toPointId : edge.fromPointId;
        const other = mapPoints.find((candidate) => candidate.id === otherId);
        return other ? { edge, other } : null;
      })
      .filter((item): item is NonNullable<typeof item> => Boolean(item));
  }, [isRoot, pointEdges, id, mapPoints]);

  const graphWidth = Math.max(280, Math.min(windowWidth - 32, 430));
  const graphHeight = 455;
  const center = { x: graphWidth / 2, y: graphHeight / 2 };

  const positions = useMemo(() => {
    const result: Record<string, Point> = {};
    const radius = children.length <= 4 ? 132 : 150;
    children.forEach((child, index) => {
      const angle = -Math.PI / 2 + (index * Math.PI * 2) / Math.max(1, children.length);
      result[child.id] = {
        x: center.x + Math.cos(angle) * radius,
        y: center.y + Math.sin(angle) * radius,
      };
    });
    return result;
  }, [children, graphWidth, graphHeight]);

  if (!title) {
    return (
      <Screen>
        <Pressable onPress={() => router.back()}><Text style={styles.back}>← Map</Text></Pressable>
        <Text style={styles.missing}>This point is not here.</Text>
      </Screen>
    );
  }

  const graphOpacity = enter.interpolate({ inputRange: [0, 1], outputRange: [0, 1] });
  const graphScale = enter.interpolate({ inputRange: [0, 1], outputRange: [0.95, 1] });
  const dimOpacity = focus.interpolate({ inputRange: [0, 1], outputRange: [1, 0.14] });
  const selectedScale = focus.interpolate({ inputRange: [0, 1], outputRange: [1, 1.12] });

  function enterChild(childId: string) {
    if (focusId) return;
    setFocusId(childId);
    focus.setValue(0);
    Animated.timing(focus, { toValue: 1, duration: 165, useNativeDriver: true }).start(() => {
      router.push(`/map-point/${childId}`);
      setTimeout(() => {
        focus.setValue(0);
        setFocusId(null);
      }, 220);
    });
  }

  function goBackThroughCenter() {
    if (focusId) return;
    setFocusId('center');
    focus.setValue(0);
    Animated.timing(focus, { toValue: 1, duration: 145, useNativeDriver: true }).start(() => {
      router.back();
      setTimeout(() => {
        focus.setValue(0);
        setFocusId(null);
      }, 190);
    });
  }

  async function createChild() {
    const clean = childTitle.trim();
    if (!clean || children.length >= MAX_CHILD_POINTS) return;
    const ok = await addMapPoint({
      id: `point-${Date.now()}`,
      title: clean,
      createdAt: new Date().toISOString(),
      parentPointId: id,
    });
    if (ok) {
      setChildTitle('');
      setAddingChild(false);
    }
  }

  async function saveIdentity() {
    await renameIdentity(identityDraft);
    setEditingIdentity(false);
    setMenuOpen(false);
  }

  async function connectPoint() {
    if (isRoot || !target || !linkLabel.trim()) return;
    const ok = await addPointEdge({
      id: `point-edge-${Date.now()}`,
      fromPointId: id!,
      toPointId: target,
      label: linkLabel.trim(),
      createdAt: new Date().toISOString(),
    });
    setMessage(ok ? 'Connected.' : 'That link already exists, or one point has reached its link limit.');
    if (ok) {
      setConnecting(false);
      setTarget('');
      setLinkLabel('connects with');
      setMenuOpen(false);
    }
  }

  const availableTargets = mapPoints.filter(
    (candidate) => candidate.id !== id && !connections.some((connection) => connection.other.id === candidate.id),
  );

  return (
    <Screen>
      <View style={styles.topRow}>
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <Text style={styles.back}>← {isRoot ? 'Map' : parentTitle || 'Map'}</Text>
        </Pressable>
        <View style={styles.topActions}>
          <Pressable disabled={children.length >= MAX_CHILD_POINTS} onPress={() => setAddingChild((value) => !value)} hitSlop={12}>
            <Text style={[styles.add, children.length >= MAX_CHILD_POINTS && styles.disabled]}>＋</Text>
          </Pressable>
          <Pressable onPress={() => setMenuOpen((value) => !value)} hitSlop={12}><Text style={styles.more}>•••</Text></Pressable>
        </View>
      </View>

      {addingChild ? (
        <View style={styles.addBox}>
          <Text style={styles.addLabel}>INSIDE {title.toUpperCase()}</Text>
          <TextInput
            value={childTitle}
            onChangeText={setChildTitle}
            autoFocus
            placeholder="Name this place"
            placeholderTextColor={colors.muted}
            style={styles.pointInput}
          />
          <View style={styles.addActions}>
            <Pressable onPress={() => { setAddingChild(false); setChildTitle(''); }}><Text style={styles.cancel}>Cancel</Text></Pressable>
            <Pressable disabled={!childTitle.trim()} onPress={createChild}><Text style={[styles.keep, !childTitle.trim() && styles.disabled]}>Create</Text></Pressable>
          </View>
        </View>
      ) : null}

      {editingIdentity ? (
        <View style={styles.addBox}>
          <Text style={styles.addLabel}>NAME THE CENTER</Text>
          <TextInput value={identityDraft} onChangeText={setIdentityDraft} autoFocus style={styles.pointInput} />
          <View style={styles.addActions}>
            <Pressable onPress={() => setEditingIdentity(false)}><Text style={styles.cancel}>Cancel</Text></Pressable>
            <Pressable onPress={saveIdentity}><Text style={styles.keep}>Keep</Text></Pressable>
          </View>
        </View>
      ) : null}

      {menuOpen ? (
        <View style={styles.menu}>
          {isRoot ? (
            <Pressable onPress={() => setEditingIdentity(true)} style={styles.menuRow}><Text style={styles.menuText}>Rename {mapIdentityLabel}</Text></Pressable>
          ) : null}
          {!isRoot && connections.length < MAX_POINT_CONNECTIONS && availableTargets.length ? (
            <Pressable onPress={() => setConnecting((value) => !value)} style={styles.menuRow}><Text style={styles.menuText}>Link another point</Text></Pressable>
          ) : null}
          {!isRoot ? (
            <Pressable
              onPress={async () => {
                await removeMapPoint(id!);
                router.back();
              }}
              style={styles.menuRow}
            >
              <Text style={styles.menuMuted}>Remove this place</Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}

      {connecting ? (
        <View style={styles.connectionEditor}>
          <Text style={styles.addLabel}>LINK {title.toUpperCase()}</Text>
          {availableTargets.slice(0, 8).map((candidate) => (
            <Pressable key={candidate.id} onPress={() => setTarget(candidate.id)} style={styles.targetRow}>
              <Text style={styles.radio}>{target === candidate.id ? '●' : '○'}</Text>
              <Text style={styles.targetText}>{candidate.title}</Text>
            </Pressable>
          ))}
          <TextInput value={linkLabel} onChangeText={setLinkLabel} style={styles.linkInput} placeholder="Name the link" placeholderTextColor={colors.muted} />
          <View style={styles.addActions}>
            <Pressable onPress={() => setConnecting(false)}><Text style={styles.cancel}>Cancel</Text></Pressable>
            <Pressable disabled={!target || !linkLabel.trim()} onPress={connectPoint}><Text style={[styles.keep, (!target || !linkLabel.trim()) && styles.disabled]}>Connect</Text></Pressable>
          </View>
          {message ? <Text style={styles.message}>{message}</Text> : null}
        </View>
      ) : null}

      <Animated.View style={[styles.graphWrap, { opacity: graphOpacity, transform: [{ scale: graphScale }] }]}> 
        <View style={[styles.graph, { width: graphWidth, height: graphHeight }]}> 
          <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, focusId ? { opacity: dimOpacity } : null]}> 
            {children.map((child) => {
              const p = positions[child.id];
              if (!p) return null;
              return <View key={`edge-${child.id}`} style={[styles.edge, lineStyle(center, p)]} />;
            })}
            {pointEdges.map((edge) => {
              const a = positions[edge.fromPointId];
              const b = positions[edge.toPointId];
              if (!a || !b) return null;
              return <View key={edge.id} style={[styles.edgeStrong, lineStyle(a, b)]} />;
            })}
          </Animated.View>

          <Animated.View
            style={[
              styles.centerWrap,
              { left: center.x - 47, top: center.y - 47 },
              focusId === 'center' ? { transform: [{ scale: selectedScale }] } : focusId ? { opacity: dimOpacity } : null,
            ]}
          >
            <Pressable onPress={goBackThroughCenter} style={styles.centerNode} accessibilityLabel={`Return from ${title}`}>
              <Text numberOfLines={2} style={styles.centerTitle}>{title}</Text>
              <Text style={styles.centerHint}>tap to return</Text>
            </Pressable>
          </Animated.View>

          {children.map((child) => {
            const p = positions[child.id];
            if (!p) return null;
            const childChildren = mapPoints.filter((candidate) => parentOf(candidate) === child.id).length;
            const childItems = mapItems.filter((item) => item.pointId === child.id).length;
            return (
              <Animated.View
                key={child.id}
                style={[
                  styles.nodeWrap,
                  { left: p.x - 40, top: p.y - 40 },
                  focusId === child.id ? { transform: [{ scale: selectedScale }] } : focusId ? { opacity: dimOpacity } : null,
                ]}
              >
                <Pressable onPress={() => enterChild(child.id)} style={styles.node} accessibilityLabel={`Enter ${child.title}`}>
                  <Text numberOfLines={2} style={styles.nodeTitle}>{child.title}</Text>
                  {childChildren || childItems ? <Text style={styles.nodeMeta}>{childChildren ? `${childChildren} · ` : ''}{childItems}</Text> : null}
                </Pressable>
              </Animated.View>
            );
          })}
        </View>
      </Animated.View>

      <View style={styles.bottomBar}>
        <Pressable onPress={() => router.push(`/map-shelf/${id}`)} style={styles.bottomAction}>
          <Text style={styles.bottomTitle}>Shelf</Text>
          <Text style={styles.bottomMeta}>{scopeItems.length}</Text>
        </Pressable>
        <View style={styles.bottomDivider} />
        <View style={styles.bottomActionStatic}>
          <Text style={styles.bottomTitle}>Inside</Text>
          <Text style={styles.bottomMeta}>{children.length}</Text>
        </View>
        {!isRoot ? (
          <>
            <View style={styles.bottomDivider} />
            <View style={styles.bottomActionStatic}>
              <Text style={styles.bottomTitle}>Links</Text>
              <Text style={styles.bottomMeta}>{connections.length}</Text>
            </View>
          </>
        ) : null}
      </View>

      {children.length === 0 ? <Text style={styles.empty}>Nothing is inside this place yet. Add a point only when you want to distinguish something within it.</Text> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  topRow: { minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 18 },
  topActions: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  back: { fontFamily: sans, fontSize: 11, color: colors.muted },
  add: { width: 36, height: 36, textAlign: 'center', paddingTop: 4, borderRadius: 18, backgroundColor: colors.soft, fontFamily: sans, fontSize: 22, lineHeight: 25, color: colors.text, fontWeight: '300', overflow: 'hidden' },
  more: { width: 36, height: 36, textAlign: 'center', paddingTop: 8, borderRadius: 18, backgroundColor: colors.soft, fontFamily: sans, fontSize: 12, letterSpacing: 1, color: colors.text, overflow: 'hidden' },
  disabled: { opacity: 0.28 },
  missing: { fontFamily: serif, fontSize: 26, color: colors.text, marginTop: 28 },
  addBox: { marginTop: 14, borderRadius: 20, backgroundColor: colors.soft, padding: 14 },
  addLabel: { fontFamily: sans, fontSize: 8, letterSpacing: 1.2, color: colors.tertiary },
  pointInput: { marginTop: 7, minHeight: 48, borderRadius: 16, backgroundColor: colors.background, paddingHorizontal: 12, fontFamily: serif, fontSize: 18, color: colors.text },
  addActions: { marginTop: 10, flexDirection: 'row', justifyContent: 'flex-end', gap: 10 },
  cancel: { fontFamily: sans, fontSize: 10, color: colors.muted, backgroundColor: colors.background, paddingHorizontal: 13, paddingVertical: 9, borderRadius: 16, overflow: 'hidden' },
  keep: { fontFamily: sans, fontSize: 10, color: colors.inverse, backgroundColor: colors.text, paddingHorizontal: 13, paddingVertical: 9, borderRadius: 16, overflow: 'hidden' },
  menu: { marginTop: 12, borderRadius: 18, backgroundColor: colors.soft, padding: 6 },
  menuRow: { minHeight: 42, borderRadius: 14, justifyContent: 'center', paddingHorizontal: 12 },
  menuText: { fontFamily: sans, fontSize: 10.5, color: colors.text },
  menuMuted: { fontFamily: sans, fontSize: 10.5, color: colors.danger },
  connectionEditor: { marginTop: 12, borderRadius: 20, backgroundColor: colors.soft, padding: 14 },
  targetRow: { minHeight: 40, flexDirection: 'row', alignItems: 'center', gap: 10 },
  radio: { width: 18, fontFamily: sans, fontSize: 11, color: colors.text },
  targetText: { fontFamily: serif, fontSize: 16, color: colors.text },
  linkInput: { marginTop: 7, minHeight: 46, borderRadius: 16, backgroundColor: colors.background, paddingHorizontal: 12, fontFamily: serif, fontSize: 16, color: colors.text },
  message: { fontFamily: sans, fontSize: 9, color: colors.muted, marginTop: 10 },
  graphWrap: { alignItems: 'center', marginTop: 6 },
  graph: { position: 'relative', overflow: 'hidden', borderRadius: 30, backgroundColor: colors.canvas },
  edge: { position: 'absolute', height: 1, backgroundColor: '#DCDCE0' },
  edgeStrong: { position: 'absolute', height: 1.2, backgroundColor: '#A7A7AC' },
  centerWrap: { position: 'absolute', width: 94, height: 94 },
  centerNode: { width: 94, height: 94, borderRadius: 47, backgroundColor: colors.text, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 10, shadowColor: '#000', shadowOpacity: 0.13, shadowRadius: 14, shadowOffset: { width: 0, height: 7 }, elevation: 5 },
  centerTitle: { fontFamily: serif, fontSize: 17, lineHeight: 20, color: colors.inverse, textAlign: 'center' },
  centerHint: { fontFamily: sans, fontSize: 6.5, letterSpacing: 0.5, color: '#BDBDBD', marginTop: 5 },
  nodeWrap: { position: 'absolute', width: 82, height: 82 },
  node: { width: 82, height: 82, borderRadius: 41, backgroundColor: colors.background, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8, shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 11, shadowOffset: { width: 0, height: 5 }, elevation: 3 },
  nodeTitle: { fontFamily: serif, fontSize: 13, lineHeight: 16, color: colors.text, textAlign: 'center' },
  nodeMeta: { fontFamily: sans, fontSize: 7, color: colors.tertiary, marginTop: 4 },
  bottomBar: { minHeight: 64, marginTop: 12, borderRadius: 22, backgroundColor: colors.soft, flexDirection: 'row', alignItems: 'stretch', padding: 5 },
  bottomAction: { flex: 1, borderRadius: 17, backgroundColor: colors.background, alignItems: 'center', justifyContent: 'center' },
  bottomActionStatic: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  bottomDivider: { width: 0 },
  bottomTitle: { fontFamily: sans, fontSize: 9.5, color: colors.text, fontWeight: '600' },
  bottomMeta: { fontFamily: sans, fontSize: 8, color: colors.muted, marginTop: 4 },
  empty: { fontFamily: sans, fontSize: 11.5, lineHeight: 18, color: colors.muted, textAlign: 'center', paddingHorizontal: 28, marginTop: 17 },
});
