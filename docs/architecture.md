# Architecture

![Depths architecture](assets/architecture.svg)

Depths is one Expo / React Native codebase (TypeScript, Expo Router) for
iOS, Android, and web, backed by Supabase for accounts and, eventually,
content.

## The client

- **Screens** live in `app/` as Expo Router routes: five tabs (Home, Paths,
  Compose, Map, You) and stack screens for the Path reader, comments,
  creator pages, Carry, placement, and auth.
- **DepthContext** (`context/DepthContext.tsx`) owns all content state:
  created Paths, comments, follows, and the Map (points, items, edges, and
  the centre label). It is also where the product's structural rules are
  enforced — at most 7 child points per point, at most 3 connections per
  point, no duplicate or self connections — and where deleting a point
  promotes its children and items upward rather than deleting them.
- **AuthContext** (`context/AuthContext.tsx`) owns the Supabase session
  and the signed-in user's profile. `app/_layout.tsx` uses it to redirect
  unauthenticated users to the auth screen.
- **Mirror** (`lib/mapAssist.ts`) is a pure function over local data. It
  tokenises text (with a stopword list), builds word-frequency bags, and
  scores each Map point by weighted overlap with a new thought's words —
  point titles weigh most, then items kept at the point, then child
  titles. It returns up to three placement suggestions, each with a
  plain-language reason, plus candidate names for a new point drawn from
  the thought's most characteristic words. It has no side effects: the
  calling screen shows the suggestions, and only the user's choice writes
  anything.

## Storage, today

All content is persisted on the device with AsyncStorage under
`depth.*.v09` keys. Supabase Auth sessions persist alongside it (AsyncStorage
on native, the standard web storage on web).

## The server, ready and waiting

`supabase/migrations/` defines ten tables — `profiles`, `paths`,
`path_blocks`, `comments`, `follows`, `map_nodes`, `map_edges`,
`map_items`, `mirror_suggestions`, `mirror_feedback` — with row level
security enabled on all of them. A trigger creates a profile when a user
signs up, using the display name and handle supplied as auth metadata.
Published content is readable according to its policies; Map and Mirror
tables are owner-only.

`lib/depthDb.ts` implements the client side of this schema (fetch and
create Paths, comments, and Map data). Nothing imports it yet. Connecting
it — one vertical slice first — is Alpha 0.3, described in
[../ROADMAP.md](../ROADMAP.md).

## Data model in one paragraph

A **Path** is an ordered list of **blocks** (writing, poem, experience,
research, quote, fragment, question, image) with an author, tags, and a
shelf. A **Map** is a tree of **points** rooted at the user's centre; each
point holds **items** (title, body, and an origin: *mine*, *encountered*,
or *source*) and may be joined to other points by labelled **edges**.
Comments on a Path are typed as thought, question, connection, or
disagreement.
