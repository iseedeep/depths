# Roadmap

Depths is an alpha. This document says what is planned, in the order it is
planned, and just as importantly what is not planned. It is a statement of
intent, not a schedule.

## Next: Alpha 0.3 — one slice of content goes remote

The Postgres schema and the data layer in `lib/depthDb.ts` already exist.
Alpha 0.3 connects exactly one complete vertical slice, end to end:

**publish a Path → fetch it from another account → Carry from it → the
carried item persists in the Map.**

One slice, deliberately. Auth was isolated in 0.2 for the same reason: when
something breaks, it should be obvious which layer broke. Comments,
follows, and full Map sync follow only after this slice is boring.

## After that

- **Map sync**, under the owner-only policies already in the schema, so a
  Map survives a lost phone.
- **Export.** A person should be able to take their whole Map out of
  Depths in an open format. Software that holds your thinking and will not
  let it leave has the relationship backwards.
- **Screenshots and a short demonstration** in the README, captured from
  the running app with sample content.
- **A small automated test suite**, starting with Mirror's scoring and the
  Map's structural limits (7 per level, 3 connections), which are the
  rules the product most depends on.
- **Session storage hardening** before 1.0 (see SECURITY.md).

## Mirror, carefully

Mirror will be revisited only with evidence from real use: which
suggestions were accepted, which were placed elsewhere, which were
dismissed. The likely direction is better evidence for its reasons, not a
larger model. Whatever changes, the rule does not: Mirror suggests, the
person decides, and nothing in a Map changes without confirmation.

## Not planned

- No feed, no algorithmic ranking of Paths, no trending.
- No streaks, scores, or other engagement mechanics.
- No advertising and no analytics on reading behaviour.
- No generative writing features. Depths is for your words and other
  people's; it will not offer to write either for you.

## Versioning

While the product is pre-1.0, releases are numbered as alphas
(`0.3.0-alpha.1` and so on). The first public release of the current code
is proposed as **v0.2.0-alpha.1**: it is the Alpha 0.2 accounts build, with
release preparation on top, and calling it anything steadier would
overstate it.
