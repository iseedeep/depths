# Depths — release review pack

Prepared for the maintainer's review. **Nothing has been published.** There
is no remote repository; this pack and the local git history in this
directory are the entire deliverable. Read this, decide the open questions
at the end, and only then does anything go public.

## Summary of what was done

The supplied package (`depth-alpha-0.2-auth.zip`) was extracted into this
directory, inspected file by file, and prepared as a fresh open-source
repository:

- **Documentation written:** README.md (rewritten for the public —
  vision, philosophy, functionality, architecture, installation, privacy,
  limitations), CONTRIBUTING.md, CHANGELOG.md, SECURITY.md, ROADMAP.md,
  a proposed MIT LICENSE, `docs/architecture.md` with a diagram, and
  `docs/screenshots.md`. The original Alpha 0.2 development notes are
  preserved at `docs/alpha-0.2-notes.md`.
- **Code improved, conservatively** (details below). No features added, no
  working behaviour rewritten, no dependency removed.
- **The shipped `.env` was removed** and is not in this repository. Only
  `.env.example` with placeholder values remains.
- **Assets created:** a repository banner and an architecture diagram
  (both hand-authored SVG, ink on white). Screenshots could not be
  captured in the preparation environment — see *Known issues*.
- **A demonstration video was not made.** The app builds for web (below),
  but the preparation environment has no working headless browser to
  record it with (a Chromium download stalled and was abandoned rather
  than faked around). `docs/screenshots.md` contains the exact capture
  list for screenshots and, by extension, a demo.

## Inspection findings (what the project actually is)

- Expo / React Native + TypeScript, ~5,600 lines, Expo Router screens,
  two contexts (`AuthContext`, `DepthContext`), a small `lib/` layer, and
  a 10-table Supabase Postgres schema with row level security on every
  table.
- **Alpha 0.2's accounts are real.** Supabase Auth sign-up/sign-in,
  session persistence, and a profile row created by trigger from the
  display name and handle in auth metadata.
- **Content is local.** Paths, comments, follows, and the Map persist in
  AsyncStorage (`depth.*.v09`). This is a deliberate milestone boundary,
  documented in the original notes, not an accident.
- **`lib/depthDb.ts` is written but never imported.** The remote layer for
  Paths, comments, and the Map exists and type-checks; no screen calls
  it. It is the Alpha 0.3 foundation, and it is documented as unwired in
  the README, the architecture notes, and the roadmap — not deleted and
  not oversold.
- **Mirror is `lib/mapAssist.ts`**: transparent local bag-of-words
  scoring with a stopword list, weighted toward point titles, returning
  placement suggestions with a plain-language reason and candidate point
  names. No model, no network. Suggestions only.
- Four route files (`compose`, `reflect`, `find-path`, `path-player`) are
  one-line redirects kept for old links. They look like stubs; they are
  intentional, and they were left alone.
- The supplied package contained **no `package-lock.json`** and **no git
  history**. A lockfile has been generated (see below); the git-history
  part of the security audit is therefore: there is no history to audit,
  and this repository starts fresh.

## Code changes made (all of them)

1. **Type checking repaired — the headline fix.** As shipped,
   `npm run typecheck` failed immediately on a TypeScript 6 configuration
   error (`baseUrl` deprecated, TS5101) before examining any code — so the
   project's own safety net had silently never run under its pinned
   TypeScript. Removing `baseUrl` from `tsconfig.json` (the `@/*` paths
   resolve relative to the config file without it) surfaced **593 errors**.
   Investigation showed almost all of them had one root cause:
   `fontWeight: '650'`, which current React Native types do not accept,
   appeared 29 times and degraded the inferred type of every style sheet
   containing it, cascading into hundreds of false-looking errors in
   unrelated files. Changing `'650'` to `'600'` (the nearest accepted
   weight) reduced the count to **9**. Those 9 were fixed individually:
   - `StyleSheet.absoluteFillObject`, removed from React Native's types,
     replaced with `StyleSheet.absoluteFill` in `app/carry.tsx` and
     `app/place-item.tsx` (same object, same rendering).
   - Three closures in `app/path/[id].tsx` and `app/comments/[id].tsx`
     used a possibly-undefined `path` after the screen's own missing-Path
     guard; each function now re-checks before use. No behaviour change —
     the guard above already returns early.
   Result: **typecheck passes with 0 errors.**
2. **Every `any` removed (there were 5).** `lib/depthDb.ts` now types its
   two joined query results from the schema types (`PathRow`,
   `PathBlockRow`, `CommentRow` are now exported from
   `types/database.ts`, with the join shapes declared in `depthDb.ts`).
   `app/auth.tsx` handles `unknown` errors properly. `TapScale` no longer
   casts its style to `any`.
3. **Error handling at two async boundaries.** Profile loading
   (`AuthContext`) and local-content restore (`DepthContext`) previously
   let failures escape as unhandled promise rejections. Both now catch,
   log a `[Depth]` warning in the existing style, and fall back to a safe
   default (no profile; empty local state, still marked hydrated).
4. **`SafeAreaProvider` added** at the root (`app/_layout.tsx`).
   `useSafeAreaInsets` in the Carry and Place-item sheets requires it to
   report real insets; without a provider those sheets silently received
   initial values.
5. **`package-lock.json` generated** by the verified install, so a fresh
   clone installs the same dependency tree.
6. **`.gitignore` extended** (build output, all `.env.*` except the
   example, editor files, local Supabase state, coverage).

**Dependencies: none removed.** Every entry in `package.json` was checked
against the code. Four are not imported by name in app code —
`react-native-screens` and `react-dom` / `react-native-web` are required
by Expo Router and the web target respectively, and removing any of them
would break the build rather than clean it. All direct dependencies are
MIT-licensed; TypeScript is Apache-2.0. There are no licensing conflicts
with the proposed MIT licence.

## Test and build results (exact)

Environment: Node v24.22.1, npm 10.9.4, this machine.

| Step | Command | Result |
| --- | --- | --- |
| Install | `npm install --no-audit --no-fund` | **Passed.** Completed in ~2 min; generated `package-lock.json`. |
| Typecheck, as shipped | `npm run typecheck` | **Failed before checking code** — TS5101 config error only. |
| Typecheck, after config fix only | `npx tsc --noEmit` | 593 errors (see root cause above). |
| Typecheck, final | `npx tsc --noEmit` | **Passed, exit 0, 0 errors.** |
| Web build | `CI=1 npx expo export --platform web` | **Passed.** Bundle and `index.html` exported (JS bundle ~1.6 MB). Expo printed a benign "something prevented Expo from exiting" notice after a successful export. |
| Automated tests | — | **None exist.** There was no test setup in the package and none was invented during preparation; type checking is the only automated check. Adding a small suite is on the roadmap. |
| `npm audit` | `npm audit` | **Could not run** — this environment's package-registry policy blocks the audit endpoint. Unverified; run it after cloning elsewhere. |
| Screenshots / demo | headless Chromium via Playwright | **Could not run** — no browser is installed in this environment and the Chromium download stalled. See Known issues. |
| Supabase migrations | — | **Not executed.** No database was available in this environment; the SQL was read and audited, not applied. The README's install flow was verified up to install + typecheck + web export. |
| Native build (iOS/Android) | — | **Not attempted** — no simulator or device tooling here. The web export exercises the same TypeScript and bundling path, but native behaviour is unverified. |

## Security and privacy audit results

Scope: every file in the supplied package (there is no git history to
audit — the package contained no `.git`).

- **Credentials: one finding, handled.** The zip shipped a real `.env`
  containing a live Supabase project URL and publishable key. The key
  value is not reproduced anywhere in this pack or the prepared repo.
  The file was **deleted from the prepared repository**, `.gitignore`
  covers `.env` and `.env.*`, and `git ls-files` was checked to confirm
  no `.env` is tracked. Context that matters: a publishable key is
  designed to be exposed in client apps — this is a hygiene failure, not
  a breach — *provided* row level security is correct, which is why the
  next point matters.
- **Row level security: present and owner-scoped.** RLS is enabled on all
  10 tables. Map and Mirror tables (`map_nodes`, `map_edges`,
  `map_items`, `mirror_suggestions`, `mirror_feedback`) have owner-only
  select/insert/update/delete policies keyed to `auth.uid()`. Profiles
  are publicly readable with owner-only update; published Paths and their
  blocks and comments are readable with author-scoped writes. No
  service-role key, secret key, password, token, or private key appears
  anywhere in the source (searched by pattern across all files). The one
  URL in code besides documentation links is a deliberate placeholder
  fallback in `lib/supabase.ts`.
- **Personal information: none found.** The only email-shaped string in
  the codebase is `you@example.com`, a form placeholder. No real names,
  addresses, or reflections belonging to any real person appear in the
  source.
- **Sample content: fictional, and now labelled as such.** The seed
  creators (`lib/creators.ts`), Paths (`lib/paths.ts`), and comments
  (`lib/comments.ts`) are invented people and writing, including follower
  counts and credential-style labels ("MA Philosophy"). They are sample
  data, and the README and CONTRIBUTING now say so plainly. Whether to
  keep follower counts in the sample data at all is a decision listed
  below.
- **Third-party assets: two hotlinked images.** Two seed Paths use
  Unsplash image URLs as covers. Unsplash's licence permits this, but the
  images are remote and outside the project's control; self-hosting or
  dropping them is a decision below.
- **Dependency licences: no conflicts.** All direct runtime dependencies
  are MIT; TypeScript is Apache-2.0. Nothing copyleft, nothing that
  constrains the proposed MIT licence.
- **Session storage posture, stated honestly:** on native, Supabase
  session tokens persist via AsyncStorage (the standard Expo arrangement
  at this stage). SECURITY.md records this and names hardware-backed
  storage as a pre-1.0 hardening step rather than hiding it.

## Proposed repository structure

```text
depths-release/            (repository root; code name "depth")
  README.md                Public introduction (rewritten)
  RELEASE-REVIEW.md        This pack — delete or move before publishing, your call
  CONTRIBUTING.md  CHANGELOG.md  SECURITY.md  ROADMAP.md
  LICENSE                  MIT — proposed, awaiting your approval
  .gitignore  .env.example package.json  package-lock.json
  app.json  tsconfig.json  expo-env.d.ts
  app/                     Expo Router screens (unchanged structure)
  components/  context/  lib/  types/
  supabase/migrations/     Schema + RLS, unchanged
  docs/
    architecture.md        Architecture notes
    screenshots.md         The screenshot capture list
    alpha-0.2-notes.md     The original Alpha 0.2 notes, preserved
    assets/banner.svg      Repository banner
    assets/architecture.svg  Architecture diagram
```

## Version proposal

**v0.2.0-alpha.1**, for the first public release of this code.

Reasoning: the app itself is version 0.2.0 (Alpha 0.2, accounts) on top of
the V1.7 product surface and Alpha 0.1. The release preparation changes no
product behaviour, so a new minor version would overstate it; and the
product is honestly an alpha — content is local, there are no tests — so
the `-alpha.1` suffix tells the truth to anyone who finds the repository.
The next product milestone is already named in the roadmap as Alpha 0.3.

## Remaining known issues

1. **No screenshots or demo.** The one outstanding asset. The web build
   works, but this environment has no browser to capture it with. The
   capture list and steps are in `docs/screenshots.md` — seven screens,
   sample content only, roughly fifteen minutes on a real device or
   simulator.
2. **Content is local-only** (by design for this milestone). Uninstalling
   loses the Map. This is the product's largest limitation and the README
   says so in plain terms.
3. **`lib/depthDb.ts` is dead code today** — kept deliberately as the
   Alpha 0.3 foundation, documented as unwired.
4. **No automated tests; `npm audit` unverified** in this environment;
   migrations read but not executed; native builds not attempted.
5. **Two hotlinked Unsplash covers** in seed data (licence-clean,
   control-poor).
6. **Sample follower counts** present a social graph that does not exist
   yet; they are labelled sample data but still invite a product
   decision.

## Decisions needed from you before publishing

- [ ] **The name.** The brief says **Depths**; the code says **Depth**
      everywhere it is an identifier — package name, app name and slug in
      `app.json`, bundle identifier `com.depth.think`, and the on-screen
      wordmark. Documentation in this pack uses *Depths* as the project
      name and keeps `depth` in code. Renaming the bundle identifier
      later breaks app identity, so decide now: keep the split (project
      "Depths", app "Depth"), rename the app fully to Depths before
      anyone installs it, or standardise on Depth. Nothing was renamed
      during preparation.
- [ ] **The licence.** `LICENSE` contains the standard MIT text with
      copyright holder "Ankaer". Confirm the holder name and that MIT is
      the licence you want; it takes effect at publication.
- [ ] **The version.** Confirm `v0.2.0-alpha.1`, or choose another.
- [ ] **Screenshots.** Capture the seven screens in
      `docs/screenshots.md` (needs a device/simulator and a throwaway
      Supabase project), or publish without them and add them after.
- [ ] **Sample social proof.** Keep the fictional creators' follower
      counts and labels as clearly-marked sample data, or strip the
      numbers before release.
- [ ] **Unsplash covers.** Keep the two hotlinked cover images, replace
      them with self-hosted files, or remove them.
- [ ] **This review pack.** `RELEASE-REVIEW.md` is written for you, not
      for the public. Delete it, or move it out of the repository, before
      publishing — or keep it, if you prefer the preparation to be part of
      the project's visible history.
- [ ] **Repository host details** when you are ready: owner/name (the
      natural choice being `depths`), and the contact route SECURITY.md
      points reporters to (it currently says "the contact listed on the
      repository owner's GitHub profile" — make sure that profile lists
      one).

Nothing in this list blocks the code. The code is ready to be looked at;
the release is ready when you say it is.
