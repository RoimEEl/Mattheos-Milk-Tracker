# Mattheo's Milk Tracker

A responsive, client-side single-page app for parents to track prepared and consumed milk in ounces, with live feeding timers, statistics, history and interactive charts. All data stays on the device in IndexedDB — no backend, accounts or sync.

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
- **Multi-device sync (optional):** email magic-link sign-in through Supabase syncs records across devices, restricted to a single configured email. IndexedDB remains the local store; sync is last-write-wins by revision timestamp with delete tombstones, pulls on sign-in/focus/online/30s interval and pushes after local changes, with realtime updates when enabled. When signed in, sync runs silently with no controls; when signed out, a single **Sign in to sync** button emails a link to the configured address. Without Supabase env vars the controls are hidden and the app is fully local.

## Calculation notes

- All dates, grouping, "today" and display use **Asia/Manila** (UTC+8).
- **Daily average** = period total ÷ all calendar days in the period, including empty days.
- **Weekly average** = period total ÷ (calendar days in period ÷ 7).
- **Per-feeding average** = period total ÷ completed sessions in the period.
- Active feedings are excluded from consumption statistics.
- All-time periods run from the earliest consumption date through today.

## Tech stack

React 19, TypeScript, Vite, Tailwind CSS v4, Recharts, Lucide React, date-fns, Dexie.js (IndexedDB). Tests use Vitest and React Testing Library.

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
3. In **Authentication → URL Configuration**, set the Site URL and add redirect URLs for each origin you use (e.g. `http://localhost:5173` and your Vercel URL).
4. Keep the **Email** provider enabled (magic links are sent by Supabase).
5. Under **Authentication → Sign In / Providers** (general configuration), disable **Allow new users to sign up** so only accounts you create can sign in. In **Authentication → Users**, create each household account (or use **Generate link → Magic link** for the first sign-in).
6. Copy `.env.example` to `.env` and fill `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` from **Project Settings → API**, plus `VITE_SYNC_EMAIL` with the single household email. Add the same variables in Vercel for deployment.
7. Open the app → **Sign in to sync** → open the magic link sent to the configured email. Repeat once per device; after signing in the controls disappear and sync runs in the background. The app never creates accounts (`shouldCreateUser: false`) and only ever requests links for `VITE_SYNC_EMAIL`.

The anon key is safe in the browser because row-level security restricts every row to its owner (`auth.uid() = user_id`), and signups are disabled. Notes: Supabase's built-in email sender has rate limits (fine for one household); IndexedDB data on each device is merged into the shared table on first sync, and deletions propagate via tombstones.

## Deploying to Vercel

`vercel.json` configures the Vite build (`npm run build`, output `dist`). Import the repository in Vercel or run `vercel` with the Vercel CLI — no environment variables or backend are required.
