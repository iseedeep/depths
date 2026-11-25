import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useDepth } from '@/context/DepthContext';
import { colors, sans, serif } from '@/lib/theme';
import { MapPoint } from '@/types';

function parentOf(point: MapPoint) {
  return point.parentPointId ?? 'root';
}

export default function PlaceItemScreen() {
  const { itemId } = useLocalSearchParams<{ itemId: string }>();
  const { mapItems, mapPoints, moveMapItem } = useDepth();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const item = mapItems.find((entry) => entry.id === itemId);
  const [currentPointId, setCurrentPointId] = useState('root');
  const [saved, setSaved] = useState(false);
  const sheetY = useRef(new Animated.Value(34)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  const contentOpacity = useRef(new Animated.Value(1)).current;
  const contentX = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(sheetY, { toValue: 0, useNativeDriver: true, damping: 20, stiffness: 240, mass: 0.75 }),
      Animated.timing(opacity, { toValue: 1, duration: 180, useNativeDriver: true }),
    ]).start();
  }, [opacity, sheetY]);

  const currentPoint = currentPointId === 'root' ? null : mapPoints.find((point) => point.id === currentPointId);
  const parentId = currentPoint ? parentOf(currentPoint) : null;
  const children = useMemo(() => mapPoints.filter((point) => parentOf(point) === currentPointId), [currentPointId, mapPoints]);

  function close() {
    Animated.parallel([
      Animated.timing(sheetY, { toValue: 24, duration: 150, useNativeDriver: true }),
      Animated.timing(opacity, { toValue: 0, duration: 140, useNativeDriver: true }),
    ]).start(() => router.back());
  }

  function moveTo(pointId: string, direction: 1 | -1 = 1) {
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

  async function place() {
    if (!item || currentPointId === 'root' || saved) return;
    await moveMapItem(item.id, currentPointId);
    setSaved(true);
    setTimeout(close, 500);
  }

  if (!item) {
    return <View style={styles.fallback}><Pressable onPress={() => router.back()}><Text style={styles.fallbackText}>Close</Text></Pressable></View>;
  }

  return (
    <View style={styles.root}>
      <Pressable style={styles.backdrop} onPress={close} />
      <Animated.View style={[styles.sheet, { maxHeight: Math.min(height * 0.72, 620), paddingBottom: Math.max(insets.bottom, 12), opacity, transform: [{ translateY: sheetY }] }]}>
        <View style={styles.grabber} />
        <View style={styles.topRow}>
          {currentPointId !== 'root' ? <Pressable onPress={() => moveTo(parentId ?? 'root', -1)} style={styles.topAction}><Text style={styles.backText}>‹</Text></Pressable> : <View style={styles.topAction} />}
          <Text style={styles.sheetTitle}>Place</Text>
          <Pressable onPress={close} style={styles.topAction}><Text style={styles.closeText}>×</Text></Pressable>
        </View>

        <View style={styles.preview}>
          <Text numberOfLines={1} style={styles.meta}>{item.sourceLabel || 'UNPLACED'}</Text>
          <Text numberOfLines={1} style={styles.title}>{item.title}</Text>
          <Text numberOfLines={2} style={styles.body}>{item.body}</Text>
        </View>

        <Animated.View style={{ opacity: contentOpacity, transform: [{ translateX: contentX }], flexShrink: 1 }}>
          <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
            <Text style={styles.question}>Choose its place.</Text>
            {currentPoint ? (
              <Pressable onPress={place} style={[styles.primary, saved && styles.primarySaved]}>
                <Text style={[styles.primaryText, saved && styles.primaryTextSaved]}>{saved ? `Placed in ${currentPoint.title}` : `Add to ${currentPoint.title}`}</Text>
                <Text style={[styles.primaryMark, saved && styles.primaryTextSaved]}>{saved ? '✓' : '＋'}</Text>
              </Pressable>
            ) : null}

            <View style={styles.list}>
              {children.map((child, index) => (
                <Pressable key={child.id} onPress={() => moveTo(child.id, 1)} style={({ pressed }) => [styles.row, index > 0 && styles.divider, pressed && styles.pressed]}>
                  <View style={styles.dot} />
                  <Text style={styles.rowTitle}>{child.title}</Text>
                  <Text style={styles.chevron}>›</Text>
                </Pressable>
              ))}
            </View>
            {!children.length && !currentPoint ? <Text style={styles.empty}>Create a place on your Map first, or use Mirror for a suggestion.</Text> : null}
            {!children.length && currentPoint ? <Text style={styles.empty}>Nothing is inside {currentPoint.title}. You can still add it here.</Text> : null}
          </ScrollView>
        </Animated.View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: 'transparent', justifyContent: 'flex-end' },
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(0,0,0,0.28)' },
  sheet: { backgroundColor: '#FFF', borderTopLeftRadius: 24, borderTopRightRadius: 24, overflow: 'hidden', shadowColor: '#000', shadowOffset: { width: 0, height: -6 }, shadowOpacity: 0.08, shadowRadius: 18, elevation: 18 },
  grabber: { alignSelf: 'center', width: 36, height: 4, borderRadius: 2, backgroundColor: '#D8D8D8', marginTop: 9, marginBottom: 3 },
  topRow: { height: 50, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  topAction: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  backText: { fontFamily: sans, fontSize: 31, lineHeight: 34, color: colors.text, fontWeight: '300' },
  closeText: { fontFamily: sans, fontSize: 27, lineHeight: 29, color: colors.text, fontWeight: '300' },
  sheetTitle: { fontFamily: sans, fontSize: 14, color: colors.text, fontWeight: '600' },
  preview: { marginHorizontal: 16, paddingVertical: 13, borderTopWidth: StyleSheet.hairlineWidth, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.line },
  meta: { fontFamily: sans, fontSize: 8.5, color: colors.muted, textTransform: 'uppercase', letterSpacing: 0.4 },
  title: { fontFamily: serif, fontSize: 17, color: colors.text, marginTop: 4 },
  body: { fontFamily: serif, fontSize: 12.5, lineHeight: 18, color: colors.muted, marginTop: 3 },
  content: { paddingHorizontal: 16, paddingTop: 20, paddingBottom: 10 },
  question: { fontFamily: serif, fontSize: 25, lineHeight: 31, color: colors.text, marginBottom: 14 },
  primary: { minHeight: 58, borderRadius: 14, backgroundColor: colors.text, paddingHorizontal: 17, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 },
  primarySaved: { backgroundColor: colors.soft },
  primaryText: { fontFamily: sans, fontSize: 12, color: colors.inverse, fontWeight: '600' },
  primaryTextSaved: { color: colors.text },
  primaryMark: { fontFamily: sans, fontSize: 17, color: colors.inverse, fontWeight: '300' },
  list: { borderTopWidth: StyleSheet.hairlineWidth, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.line },
  row: { minHeight: 58, flexDirection: 'row', alignItems: 'center', gap: 12 },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line },
  dot: { width: 10, height: 10, borderRadius: 5, borderWidth: 1, borderColor: colors.text },
  rowTitle: { flex: 1, fontFamily: serif, fontSize: 17, color: colors.text },
  chevron: { fontFamily: sans, fontSize: 25, color: '#9B9B9B', fontWeight: '300' },
  empty: { fontFamily: serif, fontSize: 14, lineHeight: 21, color: colors.muted, marginTop: 14 },
  pressed: { opacity: 0.5 },
  fallback: { flex: 1, backgroundColor: 'rgba(0,0,0,0.28)', justifyContent: 'flex-end', padding: 20 },
  fallbackText: { fontFamily: sans, fontSize: 12, color: '#FFF' },
});
