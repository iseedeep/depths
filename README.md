<p align="center">
  <img src="docs/assets/wordmark.png" alt="Depth" width="340">
</p>

# Depths

Depths is a reflective knowledge-mapping environment. It is a place to keep
what you read, notice, and think — and to see, over time, how those thoughts
relate to one another.

Most software for thinking either stores text or generates it. Depths tries
to do neither on your behalf. You encounter writing by other people, you
carry what matters into a map of your own, and the map grows only where you
place things. The software may suggest a relationship. It never decides one.

> Status: **alpha**. This is version 0.2.0 (see
> [CHANGELOG.md](CHANGELOG.md)). Accounts are real; most content is still
> stored locally on the device. Read [Current limitations](#current-limitations)
> before relying on it.

## Why

The premise is simple: understanding is not a pile of notes. It is a
structure — this idea belongs near that one, this poem answers that
argument, this experience changed how both read. A list hides that
structure. A feed dissolves it. Depths gives it a surface: a personal map
whose centre is you, and which can hold only a few things at each level, so
that placing something remains a decision rather than an accumulation.

The second premise is about assistance. Depths includes a suggestion layer
called **Mirror**. Mirror looks at the words in a thought you have not yet
placed and suggests where it might belong, with its reason stated in plain
language. It is deliberately modest technology — local word matching, no
model, nothing leaves the device — and it can do exactly one thing:
suggest. Accepting, rejecting, and placing remain yours.

## Core functionality

- **Paths.** A Path is a short, composed sequence of blocks — writing, a
  poem, a quotation, a research note, a fragment, a question, an image —
  published by a creator and read as one piece. Paths live on two shelves:
  the *table*, for what is close at hand, and the *study*, for what is kept.
- **Carry.** While reading, you can carry a block or a thought of your own
  into your Map. Carried thoughts keep their source; deleting the original
  Path never deletes what you carried from it.
- **The Map.** Your knowledge map is a tree of points rooted at a centre
  labelled **I** (you can rename it). Each point holds items — your own
  writing, things you encountered, sources. Points can also be joined by a
  small number of labelled connections. Two limits are enforced by design:
  at most **7 points under any one point**, and at most **3 connections per
  point**. The map stays legible because it cannot grow carelessly.
- **Unplaced.** New thoughts that have no home yet wait in Unplaced. Mirror
  can suggest a placement there; nothing is filed automatically.
- **Comments.** Discussion on a Path is typed: a *thought*, a *question*, a
  *connection* to something else, or a *disagreement*. The kind is shown, so
  a disagreement is never mistaken for a remark.
- **Accounts.** Email and password sign-up and sign-in, with a profile
  created for each account. Protected screens require an account.

## Screenshots

Screenshots are the one release asset still outstanding — they must come
from the running app, and they have not been captured yet. See
[docs/screenshots.md](docs/screenshots.md) for the exact capture list and
steps. No mockups are used in this repository.

## Technical architecture

Depths is an [Expo](https://expo.dev) / React Native application written in
TypeScript, using Expo Router for file-based navigation. The same codebase
targets iOS, Android, and web.

```text
app/            Expo Router screens (tabs, Path reader, Map, Carry, auth)
components/     A small shared UI kit (Screen, Typography, buttons, cards)
context/        AuthContext (session + profile), DepthContext (content)
lib/            supabase.ts   Supabase client (one instance, by design)
                auth.ts       Profile reads and updates
                depthDb.ts    Remote data layer (written, not yet wired in)
                mapAssist.ts  Mirror — local placement and naming suggestions
                paths.ts      Sample Paths shipped with the app
                creators.ts   Sample creator profiles (fictional)
                comments.ts   Sample comments
                theme.ts      Colour and type tokens
types/          Domain types, and the database schema types
supabase/       Postgres migrations, including row level security policies
```

Data today has two layers, and it is worth being precise about which is
live:

- **Accounts are remote.** Supabase Auth holds users; a trigger creates a
  matching row in `profiles` from the display name and handle chosen at
  sign-up.
- **Content is local.** Paths you create, comments, follows, and the whole
  Map are stored on the device with AsyncStorage (`DepthContext`). The
  Postgres schema for the same content exists in `supabase/migrations/`,
  and `lib/depthDb.ts` implements reads and writes against it, but the app
  does not call it yet. Moving one complete slice of content to the server
  is the next milestone (see [ROADMAP.md](ROADMAP.md)).

A diagram is in [docs/architecture.md](docs/architecture.md).

## Installation

You need Node.js 20 or later and npm. Depths runs in Expo Go for a quick
look, or in a development build.

```bash
git clone <this-repository>
cd depths
npm install
cp .env.example .env
```

Accounts need a Supabase project. Without one, the app still opens and the
local prototype works; sign-in is disabled and a notice is printed at
startup.

1. Create a project at [supabase.com](https://supabase.com), or run one
   locally with the Supabase CLI (`npm run db:start`).
2. Apply the migrations: `npm run db:push` (hosted) or `npm run db:reset`
   (local).
3. Put your project URL and **publishable** key in `.env`:

```text
EXPO_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=YOUR_PUBLISHABLE_KEY
```

Never put a Supabase secret or service-role key in this app. The
publishable key is designed for clients; access is controlled by the row
level security policies in the migrations, not by hiding the key.

Then:

```bash
npx expo start
```

To check the code: `npm run typecheck`.

A quick way to see that auth works end to end: create an account in the
app, confirm your email if your project requires it, sign in, and open
**You** — your display name, handle, and email should appear. Restart the
app; you should still be signed in.

## Privacy principles

- Your Map is yours. Map points, items, and connections are private to
  your account in the schema (owner-only row level security policies), and
  today they do not leave your device at all.
- Mirror runs locally. The text it scores is never sent anywhere, and its
  suggestions are computed from your own words on the device.
- The app collects no analytics, and shows no advertising.
- Sample content is sample content. The creators, Paths, and comments that
  ship with the app are fictional, written to demonstrate the product; they
  are the sample data in `lib/creators.ts`, `lib/paths.ts`, and
  `lib/comments.ts`, and they are not real users.
- `.env` files are never committed. Only `.env.example`, with placeholder
  values, is in this repository.

## Current limitations

- Content is local-only. Uninstalling the app, or losing the device, loses
  the Map. The remote layer exists but is not connected.
- There is no sync, sharing of Maps, or export yet.
- Mirror's suggestions are simple word overlap. They are transparent and
  often useful for placement, and often wrong in interesting ways; they
  will not understand irony, negation, or synonyms.
- The sample creators have follower counts because the product surface
  includes following; there is no real social graph behind them yet.
- No automated test suite yet. Type checking is the current safety net.
- The application code name is `depth` (package name, app slug, bundle
  identifier `com.depth.think`); the project name is **Depths**. The code
  identifiers are kept for continuity.

## Future development

See [ROADMAP.md](ROADMAP.md). In short: connect the remote content layer
one vertical slice at a time, add export of the Map, then revisit Mirror
with what is learned from real use.

## Contributing

Contributions are welcome, and small ones are preferred. Please read
[CONTRIBUTING.md](CONTRIBUTING.md) first — in particular, changes that
make Mirror act without the user's confirmation will not be accepted.

## License

MIT, proposed — see [LICENSE](LICENSE). The license takes effect when the
maintainer confirms it at first publication.
