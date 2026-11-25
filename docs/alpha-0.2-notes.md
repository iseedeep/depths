# Depth Alpha 0.2 — Auth + real identity

This build keeps the V1.7 / Alpha 0.1 product surface and adds the first real account layer on top of Supabase Auth.

## What is real now

- Email/password sign up and sign in through Supabase Auth.
- Session persistence across app restarts.
- Automatic `profiles` row creation for every new auth user.
- Chosen display name and handle are passed through auth metadata and used by the profile trigger.
- Your actual Supabase profile appears in **You**.
- Sign out is available in **You → About**.
- Protected app routes redirect unauthenticated users to Auth.
- Existing local prototype content is intentionally still local for this milestone.

## Your environment

This package contains a local `.env` configured with the Supabase **Project URL** and **publishable key** supplied for this project. `.env` is ignored by git. A publishable key is designed for client applications; do not place a Supabase secret/service-role key in Expo.

## Apply the new migration

You already pushed Alpha 0.1. Alpha 0.2 adds one small migration so the automatic profile trigger can use the display name and handle selected at signup:

```powershell
npx supabase login
npx supabase link
npm run db:push
```

Expected new migration:

```text
supabase/migrations/20260922150000_auth_profile_metadata.sql
```

## Run

```powershell
npm install
npx expo install --fix
npx expo start --clear
```

## Test flow

1. Open Depth and tap **Begin**.
2. Choose **Create account**.
3. Enter a display name, handle, email, and password.
4. If your Supabase project has email confirmation enabled, confirm the email and then sign in.
5. Open **You** and confirm the real display name, handle, and email appear.
6. Close Expo Go, reopen the app, and confirm you remain signed in.
7. Go to **You → About → Sign out**, then sign back in.

In the Supabase dashboard, `Authentication → Users` should contain the account and `Table Editor → profiles` should contain the matching profile row with the same UUID.

## Why content is not remote yet

This milestone isolates Auth first. Paths, Carry, Map, comments, and follows still use the existing local context so an auth bug cannot be confused with a data-sync bug. Alpha 0.3 should switch one complete vertical slice to Supabase: **publish Path → fetch it from another account → Carry → Map → persistence**.
