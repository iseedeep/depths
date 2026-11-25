import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, PropsWithChildren, useContext, useEffect, useMemo, useState } from 'react';
import { DepthPath, MapItem, MapPoint, PathComment, PointEdge } from '@/types';

const PATHS_KEY = 'depth.paths.v09';
const COMMENTS_KEY = 'depth.comments.v09';
const MAP_ITEMS_KEY = 'depth.mapItems.v09';
const MAP_POINTS_KEY = 'depth.mapPoints.v09';
const POINT_EDGES_KEY = 'depth.pointEdges.v09';
const IDENTITY_KEY = 'depth.identityLabel.v09';
const FOLLOWING_KEY = 'depth.following.v09';

/** Keep every local graph readable. Depth may hold many points overall, but only a few children at each level. */
export const MAX_CHILD_POINTS = 7;
export const MAX_POINT_CONNECTIONS = 3;
/** Items kept without a chosen home live here until the user places them, with optional help from Mirror. */
export const UNPLACED_POINT_ID = 'unplaced';

function parentOf(point: MapPoint) {
  return point.parentPointId ?? 'root';
}

type DepthContextValue = {
  createdPaths: DepthPath[];
  comments: PathComment[];
  mapItems: MapItem[];
  mapPoints: MapPoint[];
  pointEdges: PointEdge[];
  mapIdentityLabel: string;
  followingCreators: string[];
  hydrated: boolean;
  addPath: (path: DepthPath) => Promise<void>;
  removePath: (id: string) => Promise<void>;
  addComment: (comment: PathComment) => Promise<void>;
  addMapItem: (item: MapItem) => Promise<void>;
  addMapPoint: (point: MapPoint) => Promise<boolean>;
  addPointEdge: (edge: PointEdge) => Promise<boolean>;
  moveMapItem: (id: string, pointId: string) => Promise<void>;
  renameIdentity: (label: string) => Promise<void>;
  removeMapItem: (id: string) => Promise<void>;
  removeMapPoint: (id: string) => Promise<void>;
  toggleFollowCreator: (name: string) => Promise<void>;
  isFollowingCreator: (name: string) => boolean;
};

const DepthContext = createContext<DepthContextValue | null>(null);

export function DepthProvider({ children }: PropsWithChildren) {
  const [createdPaths, setCreatedPaths] = useState<DepthPath[]>([]);
  const [comments, setComments] = useState<PathComment[]>([]);
  const [mapItems, setMapItems] = useState<MapItem[]>([]);
  const [mapPoints, setMapPoints] = useState<MapPoint[]>([]);
  const [pointEdges, setPointEdges] = useState<PointEdge[]>([]);
  const [mapIdentityLabel, setMapIdentityLabel] = useState('I');
  const [followingCreators, setFollowingCreators] = useState<string[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const [p, c, mi, mp, pe, identity, following] = await Promise.all([
          AsyncStorage.getItem(PATHS_KEY),
          AsyncStorage.getItem(COMMENTS_KEY),
          AsyncStorage.getItem(MAP_ITEMS_KEY),
          AsyncStorage.getItem(MAP_POINTS_KEY),
          AsyncStorage.getItem(POINT_EDGES_KEY),
          AsyncStorage.getItem(IDENTITY_KEY),
          AsyncStorage.getItem(FOLLOWING_KEY),
        ]);
        if (p) setCreatedPaths(JSON.parse(p));
        if (c) setComments(JSON.parse(c));
        if (mi) {
          const parsed: MapItem[] = JSON.parse(mi);
          // V1.6: the root is no longer a storage bucket. Older root items become Unplaced.
          setMapItems(parsed.map((item) => item.pointId === 'root' ? { ...item, pointId: UNPLACED_POINT_ID } : item));
        }
        if (mp) setMapPoints(JSON.parse(mp));
        if (pe) setPointEdges(JSON.parse(pe));
        if (identity) setMapIdentityLabel(identity);
        if (following) setFollowingCreators(JSON.parse(following));
      } catch (error) {
        console.warn('[Depth] Could not restore local content:', error instanceof Error ? error.message : error);
      } finally {
        setHydrated(true);
      }
    })();
  }, []);

  async function addPath(path: DepthPath) {
    const next = [path, ...createdPaths];
    setCreatedPaths(next);
    await AsyncStorage.setItem(PATHS_KEY, JSON.stringify(next));
  }

  async function removePath(id: string) {
    const nextPaths = createdPaths.filter((path) => path.id !== id);
    const nextComments = comments.filter((comment) => comment.pathId !== id);
    // A carried thought remains the user's thought/history even if its original post is deleted.
    const nextMapItems = mapItems.map((item) => item.sourcePathId === id ? { ...item, sourcePathId: undefined } : item);
    setCreatedPaths(nextPaths);
    setComments(nextComments);
    setMapItems(nextMapItems);
    await Promise.all([
      AsyncStorage.setItem(PATHS_KEY, JSON.stringify(nextPaths)),
      AsyncStorage.setItem(COMMENTS_KEY, JSON.stringify(nextComments)),
      AsyncStorage.setItem(MAP_ITEMS_KEY, JSON.stringify(nextMapItems)),
    ]);
  }

  async function addComment(comment: PathComment) {
    const next = [...comments, comment];
    setComments(next);
    await AsyncStorage.setItem(COMMENTS_KEY, JSON.stringify(next));
  }

  async function addMapItem(item: MapItem) {
    const next = [item, ...mapItems];
    setMapItems(next);
    await AsyncStorage.setItem(MAP_ITEMS_KEY, JSON.stringify(next));
  }

  async function addMapPoint(point: MapPoint) {
    const parentId = point.parentPointId ?? 'root';
    const siblingCount = mapPoints.filter((p) => parentOf(p) === parentId).length;
    if (siblingCount >= MAX_CHILD_POINTS) return false;
    const next = [...mapPoints, { ...point, parentPointId: parentId }];
    setMapPoints(next);
    await AsyncStorage.setItem(MAP_POINTS_KEY, JSON.stringify(next));
    return true;
  }

  async function addPointEdge(edge: PointEdge) {
    if (edge.fromPointId === edge.toPointId) return false;
    const already = pointEdges.some((e) =>
      (e.fromPointId === edge.fromPointId && e.toPointId === edge.toPointId) ||
      (e.fromPointId === edge.toPointId && e.toPointId === edge.fromPointId),
    );
    if (already) return false;
    const fromCount = pointEdges.filter((e) => e.fromPointId === edge.fromPointId || e.toPointId === edge.fromPointId).length;
    const toCount = pointEdges.filter((e) => e.fromPointId === edge.toPointId || e.toPointId === edge.toPointId).length;
    if (fromCount >= MAX_POINT_CONNECTIONS || toCount >= MAX_POINT_CONNECTIONS) return false;
    const next = [...pointEdges, edge];
    setPointEdges(next);
    await AsyncStorage.setItem(POINT_EDGES_KEY, JSON.stringify(next));
    return true;
  }


  async function moveMapItem(id: string, pointId: string) {
    const next = mapItems.map((item) => item.id === id ? { ...item, pointId } : item);
    setMapItems(next);
    await AsyncStorage.setItem(MAP_ITEMS_KEY, JSON.stringify(next));
  }

  async function renameIdentity(label: string) {
    const clean = label.trim() || 'I';
    setMapIdentityLabel(clean);
    await AsyncStorage.setItem(IDENTITY_KEY, clean);
  }

  async function removeMapItem(id: string) {
    const next = mapItems.filter((item) => item.id !== id);
    setMapItems(next);
    await AsyncStorage.setItem(MAP_ITEMS_KEY, JSON.stringify(next));
  }

  async function removeMapPoint(id: string) {
    const target = mapPoints.find((point) => point.id === id);
    if (!target) return;
    const parentId = parentOf(target);
    // Removing a grouping should not erase the user's thought. Promote direct children/items one level upward.
    const points = mapPoints
      .filter((p) => p.id !== id)
      .map((p) => parentOf(p) === id ? { ...p, parentPointId: parentId } : p);
    const fallbackPointId = parentId === 'root' ? UNPLACED_POINT_ID : parentId;
    const items = mapItems.map((item) => item.pointId === id ? { ...item, pointId: fallbackPointId } : item);
    const edges = pointEdges.filter((edge) => edge.fromPointId !== id && edge.toPointId !== id);
    setMapPoints(points);
    setMapItems(items);
    setPointEdges(edges);
    await Promise.all([
      AsyncStorage.setItem(MAP_POINTS_KEY, JSON.stringify(points)),
      AsyncStorage.setItem(MAP_ITEMS_KEY, JSON.stringify(items)),
      AsyncStorage.setItem(POINT_EDGES_KEY, JSON.stringify(edges)),
    ]);
  }

  async function toggleFollowCreator(name: string) {
    const next = followingCreators.includes(name)
      ? followingCreators.filter((item) => item !== name)
      : [...followingCreators, name];
    setFollowingCreators(next);
    await AsyncStorage.setItem(FOLLOWING_KEY, JSON.stringify(next));
  }

  function isFollowingCreator(name: string) {
    return followingCreators.includes(name);
  }

  const value = useMemo(
    () => ({
      createdPaths, comments, mapItems, mapPoints, pointEdges, mapIdentityLabel, followingCreators, hydrated,
      addPath, removePath, addComment, addMapItem, addMapPoint, addPointEdge, moveMapItem, renameIdentity, removeMapItem, removeMapPoint,
      toggleFollowCreator, isFollowingCreator,
    }),
    [createdPaths, comments, mapItems, mapPoints, pointEdges, mapIdentityLabel, followingCreators, hydrated],
  );

  return <DepthContext.Provider value={value}>{children}</DepthContext.Provider>;
}

export function useDepth() {
  const value = useContext(DepthContext);
  if (!value) throw new Error('useDepth must be used inside DepthProvider');
  return value;
}
