# Screenshots — the outstanding release asset

The README deliberately ships without screenshots. Screenshots in this
repository must be captures of the actual running application, and they
have not been taken yet. This document is the capture list, so that taking
them is a short, mechanical job.

## Rules

- Capture the real app (Expo Go, a development build, or the web export),
  never a mockup or a recreated screen.
- Use sample content only: the fictional creators and Paths in `lib/`, a
  throwaway account, and a Map you build from sample material. No real
  person's reflections, names, or email addresses in any frame — check the
  **You** screen especially, since it shows the signed-in email.
- Phone portrait, at the device's native resolution, light mode (the app
  is light-only today).

## The list

Save as PNG in `docs/assets/screenshots/` with these names:

1. `01-launch.png` — the opening screen: the Depth wordmark and Begin.
2. `02-home.png` — Home with sample Paths.
3. `03-path.png` — a Path being read (use *The Invisible Audience*).
4. `04-map.png` — a Map with a centre, several points, items, and at least
   one labelled connection. Build it from carried sample content first.
5. `05-unplaced.png` — Unplaced, showing a Mirror placement suggestion
   with its reason.
6. `06-comments.png` — comments on a Path, showing at least one
   *disagreement*-kind comment.
7. `07-you.png` — the You screen, signed in with the throwaway account.

## How

```bash
npm install
cp .env.example .env   # add a real project's URL and publishable key for auth
npx expo start
```

## Capture attempt, 2026-11-26

A morning attempt to capture these from this machine got the web export
rebuilt and served locally (`npx expo export --platform web`, export kept
at `dist-web/`, serves HTTP 200) but could not take the screenshots:
the available browser refuses `localhost`/`127.0.0.1` addresses, and a
localtunnel never assigned a public URL. Two screens (launch, auth) are
reachable without a backend; screens 2–7 need a signed-in session, so they
need the live Supabase project and a throwaway account regardless. The
fastest path is capturing all seven in one session on a real phone or
simulator with the throwaway account, following the steps below.

Open the app on a phone or simulator, sign up with a throwaway address,
carry two or three blocks from a sample Path into the Map, place them, add
one connection, leave one item Unplaced — then capture the seven screens
above in order. On iOS Simulator, ⌘S saves a screenshot; on a device, the
usual side-button combination, then crop nothing.

When the files exist, link them from the README's Screenshots section in
a simple two-column table, and delete this note's first paragraph.
