# Baby Milk Tracker: AGENTS.md Summary

A responsive, client-side **SPA** for parents to track prepared and consumed milk, with feeding timers, averages and charts. Theme: **Soft Pastel Nursery**. Priorities are simplicity, accuracy, readability and ease of use.

## Core features
- **Preparation (formula):** The only required input is the amount (oz). SUBMIT auto-generates a unique ID and preparation timestamp, creates an active formula record and starts its timer. Prepared amount must be greater than 0; fractional oz (e.g. 4.5) are allowed.
- **Breastmilk:** A separate **Begin breastmilk** action starts an active breastmilk session with no prepared amount. **End** captures the end time immediately (before other processing), stops the timer, calculates duration and marks the session pending. The consumed ounces are then entered manually (0 or greater, fractional allowed); saving completes the record and updates stats and charts. Pending sessions survive refresh and are excluded from consumption stats. Breastmilk records have no prepared/remaining amounts and their consumed oz is editable later; timestamps are never editable.
- **Timers:** Each active record (multiple allowed) has its own HH:MM:SS timer, updated every second, calculated from timestamps and accurate after refresh or closure.
- **CONSUMED button:** Prominent on each active record. It immediately captures the time (before any other processing), stops the timer, calculates duration, completes the record, moves it to History and updates stats and charts.
  - Consumption time is never entered manually in normal use or generated at submission, and feedings never auto-complete.
- **Actual consumption:** Defaults to the prepared amount, is adjustable and editable, and must be between 0 and the prepared amount (inclusive). Fractional oz are allowed. Only actual consumption counts in statistics.
- **Dashboard:** Today's total, daily average, weekly average, latest feeding (time and amount), average per feeding and today's completed sessions, all auto-updating.
- **Charts (Recharts, interactive, real data only, formula and breastmilk as separate series):**
  - Daily consumption (two lines; date vs. oz)
  - Weekly consumption (grouped bars; week vs. oz)
  - Feeding distribution (grouped bars; feeding time vs. oz)
  - Feeding duration trend (two lines; date or session vs. minutes)
- **Filters:** Last 7, 30 or 90 days, all time, or custom range, applied to Statistics, Charts and History. Today's total and today's completed sessions cards always reflect the current day in Asia/Manila regardless of the filter; all other stats and charts use the selected period.
- **History:** Completed formula and breastmilk records, newest first, grouped by consumption date with daily totals. Type badge shown per record. Formula rows show preparation and consumption date/time, prepared, consumed and remaining oz, and duration; breastmilk rows show Started, Ended, consumed oz and duration. Only amounts are editable (formula: prepared and consumed; breastmilk: consumed only); timestamps are never editable. Records can be deleted with confirmation. Recalculation follows edits and deletes.
- **Data:** Auto-save, restore active timers, preserve history, export to JSON or CSV, import previous exports and handle corrupted or missing data gracefully.
- **Login and multi-device sync (optional):** Supabase email/password sign-in with no sign-up — accounts are created only by the owner in the Supabase dashboard. When Supabase env vars are present, the whole app is gated behind a login screen (email, password, Log in, inline errors) with a "Checking sign-in…" state while the session restores; signed in, the header shows the email and Log out (with errors shown) and sync runs silently. A single `feeding_records` table (`id`, `user_id`, `record jsonb`, `updated_at`, `deleted`) with owner-scoped row-level security (`auth.uid() = user_id`). Local IndexedDB remains primary; sync pulls the signed-in user's rows, merges last-write-wins by `updatedAt ?? createdAt`, pushes local changes and delete tombstones, and refreshes via realtime plus focus/online/30 s polling and debounced post-mutation pushes. Without `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` env vars the app runs local-only with no login.

## Calculation rules
- **Combined types:** totals, averages, session counts and latest feeding include formula and breastmilk; statistics cards show the formula/breastmilk split in their hints. Formula and breastmilk are tracked as separate series in charts. Chart duration/consumption uses each type's elapsed time (breastmilk start to end, formula prepared to consumed).
- **Daily total:** actual oz per calendar day, grouped by consumption date
- **Daily average:** total ÷ all calendar days in the period, including empty days (all time = earliest consumption date through today, inclusive)
- **Weekly average:** total ÷ period length in weeks, where weeks = calendar days in the period ÷ 7 (e.g. Last 7 days = 1, Last 30 days ≈ 4.29, Last 90 days ≈ 12.86). No Monday boundaries are used.
- **Per-feeding average:** total ÷ completed sessions
- **Remaining:** prepared − consumed
- **Duration:** consumed time − prepared time (elapsed time for active records is now − prepared time)
- The app timezone is fixed to **Asia/Manila** for all date grouping, "today", display and calculations. Midnight-crossing sessions must work correctly, and active records are excluded from consumption stats.

## Tech and data
- **Stack:** React, TypeScript, Vite, Tailwind CSS, Recharts, Lucide React, date-fns, Dexie.js (IndexedDB), @supabase/supabase-js (optional sync); dev-only: Vitest, React Testing Library. Configuration for Vercel only (no deployment performed by agents).
- **Architecture:** UI, data, calculation and sync logic are separated. No custom backend; optional Supabase (Auth + Postgres + Realtime) provides sync
- **`FeedingRecord`:** `id`, `type: "formula" | "breastmilk"` (missing type in old data/imports defaults to formula), `preparedAmount: number | null` (null for breastmilk), `consumedAmount: number | null`, `preparedAt: string` (start time for breastmilk), `consumedAt: string | null`, `status: "active" | "pending" | "completed"` (pending only for ended breastmilk awaiting oz), `createdAt: string`, `updatedAt?: string`. CSV adds an optional `type` column; old exports without it import as formula.

## Scope limits
- **Ounces only** everywhere, including storage, charts, import and export, with no other units or conversion
- No healthcare integrations; no custom backend. Optional Supabase email/password login and sync is allowed (see Login and multi-device sync)
- No medical advice, recommendations or diagnosis
- No automatic preparation or consumption detection
- No diaper, sleep, growth or medication tracking

## Visual design
- **Primary:** Sage `#91BFAF` (primary buttons, daily formula line), Powder Blue `#A9C9E8` (secondary buttons, weekly formula bars), Peach `#F5D9C8` (duration formula line), Lavender `#E9DDF2` (distribution formula bars), Soft Rose `#E8B4C0` (breastmilk series, Begin/End buttons and badge)
- **Backgrounds:** Warm Ivory `#FAF9F6` (page), White `#FFFFFF` (cards), Soft Sage `#F0F4F1` (active feedings)
- **Text:** Deep Forest `#354A45` (headings), Muted Gray `#82918B` (body)
- **Warning/delete:** Dusty Coral `#D98E82` (use dark coral `#8A3F35` for error text on light backgrounds)
- Use darker text on pastels for contrast.
- **Fonts:** Nunito Sans (headings), Inter (body; medium or semibold numbers)
- **Style:** Rounded cards (12–16px), subtle borders and shadows, generous spacing, soft buttons, clear inputs, readable chart labels and tooltips, minimal animation and decoration
- **Avoid:** Excessive gradients or glassmorphism, oversized headings, cartoons, large illustrations, saturated or competing colors and unnecessary widgets. It should be kid-friendly, not toy-like.

## Development principles
Stay within scope, put data accuracy over decoration, write reusable and maintainable components, separate logic from presentation, use TypeScript consistently, avoid unnecessary dependencies, preserve data integrity on edits and deletes, keep timers accurate, stay responsive and **add no features or technologies without approval**.