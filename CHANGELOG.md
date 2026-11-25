# Changelog

All notable changes to Depths are recorded here. The format follows
[Keep a Changelog](https://keepachangelog.com/), and versions follow
semantic versioning with an alpha suffix while the product is pre-1.0.

## [Unreleased]

### Changed

- Release preparation for open source: new README, CONTRIBUTING, SECURITY,
  and ROADMAP documents; architecture notes and diagram under `docs/`.
- The original Alpha 0.2 development notes are preserved at
  `docs/alpha-0.2-notes.md`.

### Fixed

- Type checking now passes cleanly (`npm run typecheck`, TypeScript 6).
  As shipped, the check stopped on a configuration error before examining
  any code; removing the deprecated `baseUrl` option surfaced the real
  errors, almost all of which traced to one cause: `fontWeight: '650'`,
  which the current React Native types do not accept, appearing 29 times
  and degrading the inferred type of every style sheet that contained it.
  It is now `'600'`. The remaining errors — two uses of the removed
  `StyleSheet.absoluteFillObject`, and three closures that used a possibly
  undefined Path — are fixed individually.
- Removed every `any` from the codebase: the remote data layer
  (`lib/depthDb.ts`) now types its query rows from the schema types, the
  auth screen handles unknown errors properly, and the shared TapScale
  component no longer casts its style.
- Profile loading and local-content restore now catch failures and fall
  back to a safe default with a console warning, instead of surfacing as
  unhandled promise rejections.
- The root layout now includes `SafeAreaProvider`, which
  `useSafeAreaInsets` in the Carry and Place-item sheets requires to
  report real insets.
- Added `package-lock.json` so installs are reproducible.

## [0.2.0] — Alpha 0.2: accounts

- Real accounts with Supabase Auth: email and password sign-up and
  sign-in, session persistence across restarts, sign-out.
- A `profiles` row is created automatically for each new user, taking the
  display name and handle chosen at sign-up (migration
  `20260922150000_auth_profile_metadata.sql`).
- The signed-in profile appears in **You**; protected routes redirect to
  the auth screen when signed out.
- Content (Paths, Map, comments, follows) intentionally remains local in
  this milestone, so that account problems and data problems cannot be
  confused with each other.

## [0.1.0] — Alpha 0.1

- The V1.7 product surface: Paths on the table and study shelves, the Path
  reader, Carry, the Map with its centre, points, items, and labelled
  connections, Unplaced with Mirror's placement and naming suggestions,
  typed comments, creator pages, and following.
- A complete Postgres schema for the same content, including row level
  security, written ahead of the client work that will use it
  (migration `20260922110000_depth_alpha.sql`).
- Local persistence for all content with AsyncStorage.
