export type PathBlockKind = 'writing' | 'poem' | 'experience' | 'research' | 'quote' | 'fragment' | 'question' | 'image';
export type PathShelf = 'table' | 'study';

export type PathBlock = {
  id: string;
  kind: PathBlockKind;
  title?: string;
  body: string;
  source?: string;
  imageUri?: string;
  caption?: string;
};

export type DepthPath = {
  id: string;
  title: string;
  creator: string;
  intro?: string;
  tags: string[];
  shelf?: PathShelf;
  blocks: PathBlock[];
  coverImageUri?: string;
  createdAt?: string;
  isUserCreated?: boolean;
};

export type CommentKind = 'thought' | 'question' | 'connection' | 'disagreement';

export type PathComment = {
  id: string;
  pathId: string;
  author: string;
  kind: CommentKind;
  body: string;
  createdAt: string;
  parentId?: string;
};

export type MapItemOrigin = 'mine' | 'encountered' | 'source';

export type MapPoint = {
  id: string;
  title: string;
  createdAt: string;
  /** Parent map point. `root` means directly under I. Missing values from older builds are treated as root. */
  parentPointId?: string;
};

export type MapItem = {
  id: string;
  pointId: string;
  title: string;
  body: string;
  origin: MapItemOrigin;
  sourceLabel?: string;
  sourcePathId?: string;
  createdAt: string;
};

export type PointEdge = {
  id: string;
  fromPointId: string;
  toPointId: string;
  label: string;
  createdAt: string;
};

export type CreatorProfile = {
  name: string;
  handle: string;
  bio: string;
  focus?: string;
  pathCount?: number;
  followerCount?: number;
  followingCount?: number;
  verifiedLabel?: string;
};
