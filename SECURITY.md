# Security policy

## Reporting a problem

If you find a security problem in Depths, please do not open a public
issue. Contact the maintainer privately through the contact listed on the
repository owner's GitHub profile, with enough detail to reproduce the
problem. You should get a reply within a few days. There is no bug bounty;
there is genuine gratitude.

## What matters most here

Depths holds people's thinking. The assets worth protecting are, in order:

1. The contents of a user's Map — points, items, and connections.
2. Account credentials and sessions.
3. Published Paths and comments, which are public by the author's choice.

## Design commitments

- **Keys.** The app ships only with a Supabase *publishable* key, which is
  designed to be public in client applications. A secret or service-role
  key must never appear in this repository, in the app bundle, or in an
  issue. If you find one, treat it as a security report.
- **Access control is in the database.** Row level security is enabled on
  every table in `supabase/migrations/`. Map tables
  (`map_nodes`, `map_edges`, `map_items`, `mirror_suggestions`,
  `mirror_feedback`) have owner-only policies: a signed-in user can read
  and write only their own rows. Changes to policies are security changes
  and are reviewed as such.
- **Local content stays local.** In the current alpha, Map content is
  stored on the device (AsyncStorage) and is not transmitted. Mirror's
  suggestions are computed on the device from the user's own text.
- **No secrets in the repository.** `.env` is git-ignored; only
  `.env.example` with placeholder values is committed. Sample content in
  `lib/` is fictional and contains no real person's data.

## Supported versions

Only the latest alpha receives fixes. There is no stable release yet.

## Known posture, stated plainly

- The remote data layer in `lib/depthDb.ts` is not yet wired into the app;
  when it is connected, its queries run under the same row level security
  policies described above.
- Session tokens on native are stored with AsyncStorage, following the
  standard Expo / Supabase arrangement for an app at this stage. Moving
  to a hardware-backed store is a reasonable hardening step before a 1.0
  release and is tracked in the roadmap discussion.
