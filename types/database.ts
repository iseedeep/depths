export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

type Table<Row, Insert = Partial<Row>, Update = Partial<Insert>> = {
  Row: Row;
  Insert: Insert;
  Update: Update;
  Relationships: [];
};

export type ProfileRow = {
  id: string;
  handle: string;
  display_name: string;
  bio: string;
  focus: string | null;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
};

export type PathRow = {
  id: string;
  author_id: string;
  title: string;
  intro: string | null;
  tags: string[];
  shelf: 'table' | 'study';
  status: 'draft' | 'published';
  cover_image_url: string | null;
  created_at: string;
  updated_at: string;
  published_at: string | null;
};

export type PathBlockRow = {
  id: string;
  path_id: string;
  position: number;
  kind: 'writing' | 'poem' | 'experience' | 'research' | 'quote' | 'fragment' | 'question' | 'image';
  title: string | null;
  body: string;
  source: string | null;
  image_url: string | null;
  caption: string | null;
  created_at: string;
};

export type CommentRow = {
  id: string;
  path_id: string;
  author_id: string;
  parent_id: string | null;
  kind: 'thought' | 'question' | 'connection' | 'disagreement';
  body: string;
  created_at: string;
};

type FollowRow = { follower_id: string; following_id: string; created_at: string };

type MapNodeRow = {
  id: string;
  owner_id: string;
  parent_id: string | null;
  title: string;
  created_at: string;
  updated_at: string;
};

type MapEdgeRow = {
  id: string;
  owner_id: string;
  from_node_id: string;
  to_node_id: string;
  label: string;
  created_at: string;
};

type MapItemRow = {
  id: string;
  owner_id: string;
  node_id: string | null;
  title: string;
  body: string;
  origin: 'mine' | 'encountered' | 'source';
  source_label: string | null;
  source_path_id: string | null;
  source_comment_id: string | null;
  created_at: string;
  updated_at: string;
};

type MirrorSuggestionRow = {
  id: string;
  owner_id: string;
  map_item_id: string | null;
  suggestion_kind: 'existing_node' | 'new_node' | 'merge_nodes' | 'rename_node' | 'reflection';
  suggested_node_id: string | null;
  proposed_label: string | null;
  rationale: string | null;
  evidence: Json;
  model: string | null;
  status: 'pending' | 'accepted' | 'rejected' | 'deferred';
  created_at: string;
  resolved_at: string | null;
};

type MirrorFeedbackRow = {
  id: string;
  owner_id: string;
  suggestion_id: string;
  action: 'accepted' | 'rejected' | 'renamed' | 'placed_elsewhere' | 'deferred';
  chosen_node_id: string | null;
  user_label: string | null;
  created_at: string;
};

export type Database = {
  public: {
    Tables: {
      profiles: Table<ProfileRow, {
        id: string; handle: string; display_name?: string; bio?: string; focus?: string | null; avatar_url?: string | null;
      }>;
      paths: Table<PathRow, {
        id?: string; author_id: string; title: string; intro?: string | null; tags?: string[]; shelf?: 'table' | 'study'; status?: 'draft' | 'published'; cover_image_url?: string | null; published_at?: string | null;
      }>;
      path_blocks: Table<PathBlockRow, {
        id?: string; path_id: string; position: number; kind: PathBlockRow['kind']; title?: string | null; body?: string; source?: string | null; image_url?: string | null; caption?: string | null;
      }>;
      comments: Table<CommentRow, {
        id?: string; path_id: string; author_id: string; parent_id?: string | null; kind?: CommentRow['kind']; body: string;
      }>;
      follows: Table<FollowRow, { follower_id: string; following_id: string }>;
      map_nodes: Table<MapNodeRow, { id?: string; owner_id: string; parent_id?: string | null; title: string }>;
      map_edges: Table<MapEdgeRow, { id?: string; owner_id: string; from_node_id: string; to_node_id: string; label?: string }>;
      map_items: Table<MapItemRow, {
        id?: string; owner_id: string; node_id?: string | null; title: string; body?: string; origin: MapItemRow['origin']; source_label?: string | null; source_path_id?: string | null; source_comment_id?: string | null;
      }>;
      mirror_suggestions: Table<MirrorSuggestionRow, {
        id?: string; owner_id: string; map_item_id?: string | null; suggestion_kind: MirrorSuggestionRow['suggestion_kind']; suggested_node_id?: string | null; proposed_label?: string | null; rationale?: string | null; evidence?: Json; model?: string | null; status?: MirrorSuggestionRow['status']; resolved_at?: string | null;
      }>;
      mirror_feedback: Table<MirrorFeedbackRow, {
        id?: string; owner_id: string; suggestion_id: string; action: MirrorFeedbackRow['action']; chosen_node_id?: string | null; user_label?: string | null;
      }>;
    };
    Views: Record<string, never>;
    Functions: {
      delete_map_node_promote: { Args: { p_node_id: string }; Returns: undefined };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
