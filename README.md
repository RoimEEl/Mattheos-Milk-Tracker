# Mattheo's Milk Tracker

A responsive single-page app for parents to track prepared and consumed milk in ounces, with live feeding timers, statistics, history and interactive charts. Data lives in IndexedDB on each device; optional Supabase email/password sync shares records across devices.

## Features

- **Preparation:** enter an amount in oz (fractional allowed) to start an active formula feeding with its own `HH:MM:SS` timer (accurate after refresh or reopening).
- **CONSUMED:** one press captures the time, stops the timer, completes the record and moves it to History.
- **Breastmilk:** **Begin breastmilk** starts a session with a live timer; **End** captures the end time and asks for the consumed ounces (0 or greater). Ended sessions stay pending across refresh until the oz is saved, then join History, stats and charts. Editing a breastmilk record changes consumed oz only.
- **Actual consumption:** defaults to prepared and can be edited later, always between 0 and the prepared amount.
- **Statistics cards:** today's total, daily average, weekly average, latest feeding, average per feeding and today's completed sessions — formula and breastmilk combined, with the split shown in each card's hint.
- **Charts:** daily consumption, weekly consumption, feeding distribution by time of day and duration trend — formula and breastmilk shown as separate lines or grouped bars (Soft Rose `#E8B4C0` for breastmilk).
- **Filters:** last 7/30/90 days, all time or custom range, applied to Statistics, Charts and History. Today's total and today's count always reflect today in Asia/Manila.
- **History:** completed records grouped by consumption date with daily totals; edit prepared/consumed amounts or delete with confirmation.
- **Data:** automatic IndexedDB persistence, JSON/CSV export and validated import (merges by id; nothing is saved if any record is invalid).
- **Login and multi-device sync (optional):** when Supabase is configured, the app opens on an email/password login screen and the tracker is hidden until signed in. There is no sign-up — the site owner creates accounts in Supabase. Once signed in, sync runs silently and the header shows the account email and **Log out**. IndexedDB remains the local store; sync is last-write-wins by revision timestamp with delete tombstones, pulls on sign-in/focus/online/30s interval and pushes after local changes, with realtime updates when enabled. Without Supabase env vars the app runs local-only with no login.

## Calculation notes

- All dates, grouping, "today" and display use **Asia/Manila** (UTC+8).
- **Daily average** = period total ÷ all calendar days in the period, including empty days.
- **Weekly average** = period total ÷ (calendar days in period ÷ 7).
- **Per-feeding average** = period total ÷ completed sessions in the period.
- Active feedings are excluded from consumption statistics.
- All-time periods run from the earliest consumption date through today.

## Tech stack

React 19, TypeScript, Vite, Tailwind CSS v4, Recharts, Lucide React, date-fns, Dexie.js (IndexedDB), @supabase/supabase-js (optional auth + sync). Tests use Vitest and React Testing Library.

## Getting started

Requires Node.js 22+.

```bash
npm install
npm run dev       # start development server
npm run build     # type check and production build
npm run preview   # serve the production build locally
npm test          # run unit and component tests
npm run lint      # lint with oxlint
```

## Optional: multi-device sync with Supabase

1. Create a free project at [supabase.com](https://supabase.com) (e.g. Singapore region).
2. In the SQL Editor, run [`docs/supabase-schema.sql`](docs/supabase-schema.sql) (table, owner-scoped row-level security, realtime publication). If you already ran the earlier schema, run [`docs/supabase-migrate-user-id.sql`](docs/supabase-migrate-user-id.sql) instead to add the owner column and policies.
3. Under **Authentication → Sign In / Providers** (general configuration), disable **Allow new users to sign up** so only accounts you create can sign in. In **Authentication → Users → Add user**, create your account with an email and password and check **Auto Confirm User** (otherwise login fails with "Email not confirmed").
4. Copy `.env.example` to `.env` and fill `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` from **Project Settings → API**. Add the same variables in Vercel for deployment.
5. Open the app → log in with the email and password you created. The session persists on that device; use **Log out** in the header to return to the login screen. There is no sign-up in the app.

Optional: set `VITE_BABY_PHOTO_URL` to a publicly reachable image URL (ending in `.jpg`, `.png`, `.webp`, etc.) to show a baby profile picture beside the app heading in both the header and login screen. Leave it empty to keep the milk-bottle icon.

The anon key is safe in the browser because row-level security restricts every row to its owner (`auth.uid() = user_id`), and signups are disabled. Notes: IndexedDB data on each device is merged into the shared table on first sync, and deletions propagate via tombstones. If you signed in earlier with a magic link, that user has no password — set one via the dashboard or delete and recreate the user with email + password; local records re-upload on the next sign-in.

## Deploying to Vercel

`vercel.json` configures the Vite build (`npm run build`, output `dist`). Import the repository in Vercel or run `vercel` with the Vercel CLI. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in Vercel if you want login and sync; without them the app runs local-only.
