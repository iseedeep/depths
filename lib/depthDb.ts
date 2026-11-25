import type { DepthPath, MapItem, MapPoint, PathComment, PointEdge } from '@/types';
import type { CommentRow, PathBlockRow, PathRow } from '@/types/database';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';

/** A row from the public-paths query: the path, its author name, and its blocks. */
type PublicPathRow = PathRow & {
  profiles: { display_name: string } | null;
  path_blocks: PathBlockRow[];
};

/** A row from the comments query: the comment and its author name. */
type CommentWithAuthorRow = CommentRow & {
  profiles: { display_name: string } | null;
};

function configured() {
  if (!isSupabaseConfigured) throw new Error('Supabase is not configured. Add EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY.');
}

async function currentUserId() {
  configured();
  const { data, error } = await supabase.auth.getSession();
  if (error) throw error;
  const id = data.session?.user.id;
  if (!id) throw new Error('Sign in before writing to Depth.');
  return id;
}

export async function fetchPublicPaths(limit = 30): Promise<DepthPath[]> {
  configured();
  const { data, error } = await supabase
    .from('paths')
    .select('id,title,intro,tags,shelf,cover_image_url,created_at,author_id,profiles!paths_author_id_fkey(display_name),path_blocks(id,kind,title,body,source,image_url,caption,position)')
    .eq('status', 'published')
    .order('created_at', { ascending: false })
    .limit(limit);
  if (error) throw error;

  return ((data ?? []) as unknown as PublicPathRow[]).map((row) => ({
    id: row.id,
    title: row.title,
    creator: row.profiles?.display_name ?? 'Thinker',
    intro: row.intro ?? undefined,
    tags: row.tags ?? [],
    shelf: row.shelf,
    coverImageUri: row.cover_image_url ?? undefined,
    createdAt: row.created_at,
    blocks: [...(row.path_blocks ?? [])]
      .sort((a, b) => a.position - b.position)
      .map((block) => ({
        id: block.id,
        kind: block.kind,
        title: block.title ?? undefined,
        body: block.body,
        source: block.source ?? undefined,
        imageUri: block.image_url ?? undefined,
        caption: block.caption ?? undefined,
      })),
  }));
}

export async function createRemotePath(path: Omit<DepthPath, 'id' | 'creator' | 'isUserCreated'>) {
  const authorId = await currentUserId();
  const { data: created, error } = await supabase
    .from('paths')
    .insert({
      author_id: authorId,
      title: path.title,
      intro: path.intro ?? null,
      tags: path.tags,
      shelf: path.shelf ?? 'table',
      status: 'published',
      cover_image_url: path.coverImageUri ?? null,
      published_at: new Date().toISOString(),
    })
    .select('id')
    .single();
  if (error) throw error;

  if (path.blocks.length) {
    const { error: blockError } = await supabase.from('path_blocks').insert(
      path.blocks.map((block, position) => ({
        path_id: created.id,
        position,
        kind: block.kind,
        title: block.title ?? null,
        body: block.body,
        source: block.source ?? null,
        image_url: block.imageUri ?? null,
        caption: block.caption ?? null,
      })),
    );
    if (blockError) {
      await supabase.from('paths').delete().eq('id', created.id);
      throw blockError;
    }
  }

  return created.id;
}

export async function deleteRemotePath(pathId: string) {
  const userId = await currentUserId();
  const { error } = await supabase.from('paths').delete().eq('id', pathId).eq('author_id', userId);
  if (error) throw error;
}

export async function fetchComments(pathId: string): Promise<PathComment[]> {
  configured();
  const { data, error } = await supabase
    .from('comments')
    .select('id,path_id,parent_id,kind,body,created_at,profiles!comments_author_id_fkey(display_name)')
    .eq('path_id', pathId)
    .order('created_at', { ascending: true });
  if (error) throw error;
  return ((data ?? []) as unknown as CommentWithAuthorRow[]).map((row) => ({
    id: row.id,
    pathId: row.path_id,
    author: row.profiles?.display_name ?? 'Thinker',
    kind: row.kind,
    body: row.body,
    createdAt: row.created_at,
    parentId: row.parent_id ?? undefined,
  }));
}

export async function createRemoteComment(comment: Omit<PathComment, 'id' | 'author' | 'createdAt'>) {
  const authorId = await currentUserId();
  const { data, error } = await supabase.from('comments').insert({
    path_id: comment.pathId,
    author_id: authorId,
    parent_id: comment.parentId ?? null,
    kind: comment.kind,
    body: comment.body,
  }).select('id,created_at').single();
  if (error) throw error;
  return data;
}

export async function fetchMyMap() {
  const ownerId = await currentUserId();
  const [nodes, items, edges] = await Promise.all([
    supabase.from('map_nodes').select('*').eq('owner_id', ownerId).order('created_at'),
    supabase.from('map_items').select('*').eq('owner_id', ownerId).order('created_at', { ascending: false }),
    supabase.from('map_edges').select('*').eq('owner_id', ownerId).order('created_at'),
  ]);
  if (nodes.error) throw nodes.error;
  if (items.error) throw items.error;
  if (edges.error) throw edges.error;

  const mapPoints: MapPoint[] = (nodes.data ?? []).map((n) => ({
    id: n.id,
    title: n.title,
    createdAt: n.created_at,
    parentPointId: n.parent_id ?? 'root',
  }));
  const mapItems: MapItem[] = (items.data ?? []).map((item) => ({
    id: item.id,
    pointId: item.node_id ?? 'unplaced',
    title: item.title,
    body: item.body,
    origin: item.origin,
    sourceLabel: item.source_label ?? undefined,
    sourcePathId: item.source_path_id ?? undefined,
    createdAt: item.created_at,
  }));
  const pointEdges: PointEdge[] = (edges.data ?? []).map((edge) => ({
    id: edge.id,
    fromPointId: edge.from_node_id,
    toPointId: edge.to_node_id,
    label: edge.label,
    createdAt: edge.created_at,
  }));

  return { mapPoints, mapItems, pointEdges };
}

export async function createRemoteMapNode(title: string, parentPointId?: string) {
  const ownerId = await currentUserId();
  const { data, error } = await supabase.from('map_nodes').insert({
    owner_id: ownerId,
    parent_id: !parentPointId || parentPointId === 'root' ? null : parentPointId,
    title: title.trim(),
  }).select('*').single();
  if (error) throw error;
  return data;
}

export async function createRemoteMapItem(item: Omit<MapItem, 'id' | 'createdAt'> & { sourceCommentId?: string }) {
  const ownerId = await currentUserId();
  const { data, error } = await supabase.from('map_items').insert({
    owner_id: ownerId,
    node_id: item.pointId === 'unplaced' || item.pointId === 'root' ? null : item.pointId,
    title: item.title,
    body: item.body,
    origin: item.origin,
    source_label: item.sourceLabel ?? null,
    source_path_id: item.sourcePathId ?? null,
    source_comment_id: item.sourceCommentId ?? null,
  }).select('*').single();
  if (error) throw error;
  return data;
}

export async function moveRemoteMapItem(itemId: string, pointId: string) {
  const ownerId = await currentUserId();
  const { error } = await supabase.from('map_items').update({
    node_id: pointId === 'unplaced' || pointId === 'root' ? null : pointId,
  }).eq('id', itemId).eq('owner_id', ownerId);
  if (error) throw error;
}

export async function createRemoteMapEdge(edge: Omit<PointEdge, 'id' | 'createdAt'>) {
  const ownerId = await currentUserId();
  const { data, error } = await supabase.from('map_edges').insert({
    owner_id: ownerId,
    from_node_id: edge.fromPointId,
    to_node_id: edge.toPointId,
    label: edge.label,
  }).select('*').single();
  if (error) throw error;
  return data;
}

export async function deleteRemoteMapNode(nodeId: string) {
  await currentUserId();
  const { error } = await supabase.rpc('delete_map_node_promote', { p_node_id: nodeId });
  if (error) throw error;
}

export async function removeRemoteMapItem(itemId: string) {
  const ownerId = await currentUserId();
  const { error } = await supabase.from('map_items').delete().eq('id', itemId).eq('owner_id', ownerId);
  if (error) throw error;
}
