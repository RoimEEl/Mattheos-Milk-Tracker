# Baby Milk Tracker: PLAN.md Summary

Build everything in `AGENTS.md` in **sequential phases**, testing and verifying each before moving on. Don't put all features in one large component.

## Phases
1. **Foundation:** Inspect the directory first, initialize Vite + React + TypeScript if needed, set up Tailwind, install `recharts`, `lucide-react`, `date-fns` and `dexie`, and dev dependencies `vitest` and React Testing Library. Create the folder structure, fonts, palette and responsive layout (Header, Dashboard, Preparation Form, Statistics, Analytics, History).
   - *Verify:* app runs, no build errors, layout is responsive, all sections are visible and styling matches.
2. **Data:** Set up the Dexie table, `FeedingRecord` interface, CRUD, validation, auto-persistence, corrupted or missing record handling, and JSON or CSV export/import.
   - *Verify:* CRUD works, data survives refresh, imports are validated before saving, only oz is used.
3. **Calculations (separate from UI):** Daily totals, daily, weekly and per-feeding averages, session count, latest feeding, remaining milk, duration and reporting periods (7/30/90 days, all time, custom). Handle empty days, partial periods, and midnight crossings. Weekly average divides by period length in calendar days ÷ 7 (no Monday boundaries). All "today" and date grouping uses Asia/Manila. Done before History so later phases build on it.
   - *Verify:* manually check known test cases with unit tests, using actual consumed amounts only.
4. **Preparation and timers:** Build the form (positive oz values, fractional oz allowed), auto-timestamp, create active records with independent HH:MM:SS timers, restore them after refresh or reopening, and add CONSUMED. It captures the time first, saves it, calculates duration, completes the record, stops the timer, updates the database and refreshes the views. Consumed amount defaults to prepared (between 0 and prepared inclusive) and can be edited afterward.
   - *Verify:* accurate timestamps and timers, immediate start, correct stopping, independent multiple feedings, completed records leave the active list.
5. **History and filters:** Show completed records newest first (by consumption time), grouped by consumption date, with prepared, consumed, remaining and duration. Build the reusable filter control (last 7/30/90 days, all time, custom range) and apply it to History. Support editing the prepared and consumed amounts only (timestamps are not editable) and confirmed deletion, saved to IndexedDB.
   - *Verify:* correct order, grouping, edits, deletes, persistence, filter behavior and recalculation.
6. **Statistics:** Cards for today's consumption, daily average, weekly average, latest feeding, average per feeding and today's count, with auto-updates and oz labels. Reuse the filter control; today's consumption and today's count stay fixed to today regardless of filter, all other cards follow the selected period.
   - *Verify:* matches calculations, responds to filters, edits and deletes, has empty states.
7. **Charts:** Daily trend (line), weekly trend (bar), feeding distribution (bar) and duration trend (minutes). All use real data, tooltips, readable labels, the approved palette, responsive sizing, empty states, auto-updates and the shared filter.
   - *Verify:* values match records and calculations.
8. **UI polish:** Check against `AGENTS.md`: consistency, spacing, buttons, mobile, charts, empty states, subtle transitions, contrast and accessibility. Remove clutter.
   - *Verify:* polished baby-care feel, not overly decorative.
9. **Comprehensive testing:**
   - **Feeding:** adding varied and fractional amounts, multiple active feedings, completion, editing amounts, deletion
   - **Timers:** multiple timers, refresh, close and reopen, long durations, midnight, timestamp captured at the press
   - **Calculations:** all totals, averages (incl. weekly divisor = days ÷ 7), remaining milk, duration, empty days, filter changes, Asia/Manila timezone boundaries
   - **Data:** persistence, export, import, invalid or corrupted data
   - **UI:** desktop, tablet, mobile, empty states, form validation, chart responsiveness
   - Unit tests with Vitest and React Testing Library alongside manual checks.
10. **Production:** Run type checks, tests and the production build, fix errors, check the console, verify persistence and major features, add Vercel configuration only (no deployment), and document setup and run instructions.

## Final acceptance
All `AGENTS.md` requirements are met, feeding operations and timers work accurately, CONSUMED/End generate consumption timestamps, breastmilk pending flows work and persist, stats and charts are correct (including formula/breastmilk splits), history is editable and persistent, import/export works, the UI is responsive, **only oz** is used and the production build succeeds.

## Execution rules
Follow the phase order, inspect code before changing it, don't needlessly overwrite working features, keep logic out of UI, avoid unnecessary dependencies and scope creep, update docs when decisions change, **commit and push after each phase**, **report completed work and open issues after each phase**, and don't close a phase until it passes verification.

## Resolved decisions
- Calculations module comes before History (Phase 3).
- History edits: only amounts; timestamps are never editable. Formula: prepared and consumed; breastmilk: consumed only.
- Filters apply to Statistics, Charts and History. Today's total and today's count cards are always fixed to today in Asia/Manila.
- Weekly average divisor = period length in calendar days ÷ 7.
- Timezone is fixed to Asia/Manila.
- Fractional oz allowed; formula prepared > 0; formula consumed between 0 and prepared inclusive; breastmilk consumed 0 or greater.
- Vitest + React Testing Library added as dev dependencies.
- Vercel configuration only; no deployment. Commit and push after each phase.

## Breastmilk addition (post-v1)
Design doc: `docs/superpowers/specs/2026-12-28-breastmilk-design.md`.
- **Data:** `FeedingRecord.type: 'formula' | 'breastmilk'` (missing type normalizes to formula), `preparedAmount: number | null`, new status `pending` for ended breastmilk awaiting manual oz. Timers use `preparedAt` as start time.
- **Flow:** "Begin breastmilk" starts an active session; "End" captures end time immediately, stops timer, shows ended duration and an inline consumed-oz form. Saving completes the record; pending sessions persist across refresh and are excluded from stats until completed.
- **History:** type badges; breastmilk rows show Started/Ended/Consumed/Duration; edits limited to consumed oz.
- **Statistics:** combined totals/averages/sessions/latest feeding with formula/breastmilk split hints; today cards still fixed to today.
- **Charts:** Soft Rose `#E8B4C0` for breastmilk; daily and duration charts use two lines (formula keeps its color), weekly and distribution use grouped side-by-side bars; legends and tooltips name both series.
- **Transfer:** CSV adds optional `type` column (old files import as formula); JSON carries `type`.
- **Tests:** lifecycle, validation, pending persistence, history edit, statistics split, series builders, transfer round-trip/back-compat.

## Multi-device sync (post-v1)
- **Auth:** Supabase email/password (`signInWithPassword`), no sign-up; accounts are created only in the Supabase dashboard with public signups disabled. When env vars are present, the whole app is gated behind `LoginScreen` until a session exists; session persisted by supabase-js with an initializing state during restore; Header shows email + Log out via `AccountControls` (errors shown); without env vars the app runs local-only with no login.
- **Storage:** Supabase table `feeding_records` (`id`, `user_id`, `record jsonb`, `updated_at`, `deleted`) with owner-scoped RLS (`auth.uid() = user_id`) for authenticated users; schema in `docs/supabase-schema.sql`, migration in `docs/supabase-migrate-user-id.sql`. Local Dexie v2 adds `tombstones` table.
- **Merge (`syncMerge.ts`):** last-write-wins using `updatedAt ?? createdAt` (deletions use `deletedAt`); local tombstones propagate deletes; newer remote edits resurrect deleted records. Remote timestamps normalized to ISO. Invalid remote records ignored.
- **Engine (`syncEngine.ts`):** pulls only rows owned by the signed-in user, tags pushes with `user_id`, merges, writes local changes, upserts pushed rows, removes pushed tombstones; triggers on auth sign-in, local mutations (400 ms debounce), owner-filtered realtime `postgres_changes`, window focus/online, and 30 s interval; offline shows status and waits for `online`. Works fully local when unconfigured.
- **Tests:** merge scenarios, login screen validation/error flow, app auth gate, account controls, sign-in/out errors, owner-scoped sync.
