# Contributing to Depths

Thank you for considering it. Depths is a small, deliberate project, and
contributions that respect its size and its philosophy are the ones that
will land.

## Before you start

- For anything larger than a small fix, open an issue first and describe
  what you want to change and why. A short conversation is cheaper than a
  long pull request in the wrong direction.
- One change per pull request. Refactors travel separately from behaviour
  changes.

## Setup

```bash
npm install
cp .env.example .env   # placeholder values are fine for local-only work
npm run typecheck
npx expo start
```

See the README's Installation section for the Supabase setup. You do not
need a Supabase project to work on the local content layer, the Map, or
Mirror.

## Ground rules

These come from the product, not from taste:

- **Mirror suggests; it never acts.** Mirror (`lib/mapAssist.ts`) may
  propose placements and names. It must never create, move, rename, or
  delete anything in a user's Map without that user's explicit
  confirmation. Pull requests that cross this line will be declined
  however elegant the code.
- **No engagement mechanics.** No streaks, scores, notifications designed
  to pull people back, or social pressure features. Follower counts exist
  in the sample data because the surface predates this rule being written
  down; do not build on them without a discussion first.
- **Restraint in the interface.** White, quiet, serif for reading, few
  words. If a change needs a paragraph of in-app explanation, the change
  is probably wrong.
- **The Map's limits are features.** Seven points per level, three
  connections per point (`context/DepthContext.tsx`). Do not raise them
  casually.
- **Private by default.** A user's Map content is theirs. Anything that
  sends Map content off the device needs a maintainer discussion and a
  privacy note in the README before code.

## Code expectations

- TypeScript, strict mode. `npm run typecheck` must pass with no errors,
  and new code should not introduce `any` — the codebase currently has
  none, and keeping it that way is a shared job.
- Match the existing structure: screens in `app/`, shared UI in
  `components/`, state in `context/`, everything else in `lib/`. No new
  top-level folders without a discussion.
- Handle errors at async boundaries. Storage and network failures should
  degrade quietly (a warning in the console and a safe default), not crash
  a screen.
- Do not add a dependency for something the platform or the existing
  dependencies already do. Every dependency in `package.json` is currently
  MIT-licensed; keep it that way, and say so in the pull request if you
  add one.

## Sample content

The creators, Paths, and comments in `lib/` are fictional sample content.
If you add samples, keep them clearly fictional, do not use real people's
names or writing, and do not include anyone's private reflections —
including your own, if you would not want them in a public repository
forever.

## Pull requests

- Say what changed, why, and how you checked it (typecheck output, the
  screens you opened, the flow you walked through).
- If you touched the database schema, include the migration and note any
  row level security implications.
- Screenshots help for interface changes. Use sample content only.

## Licence

By contributing, you agree that your contribution is licensed under the
project's MIT licence.
