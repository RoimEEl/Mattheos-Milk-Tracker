# Baby Milk Tracker: AGENTS.md Summary

A responsive, client-side **SPA** for parents to track prepared and consumed milk, with feeding timers, averages and charts. Theme: **Soft Pastel Nursery**. Priorities are simplicity, accuracy, readability and ease of use.

## Core features
- **Preparation:** The only required input is the amount (oz). SUBMIT auto-generates a unique ID and preparation timestamp, creates an active record and starts its timer. Prepared amount must be greater than 0; fractional oz (e.g. 4.5) are allowed.
- **Timers:** Each active record (multiple allowed) has its own HH:MM:SS timer, updated every second, calculated from timestamps and accurate after refresh or closure.
- **CONSUMED button:** Prominent on each active record. It immediately captures the time (before any other processing), stops the timer, calculates duration, completes the record, moves it to History and updates stats and charts.
  - Consumption time is never entered manually in normal use or generated at submission, and feedings never auto-complete.
- **Actual consumption:** Defaults to the prepared amount, is adjustable and editable, and must be between 0 and the prepared amount (inclusive). Fractional oz are allowed. Only actual consumption counts in statistics.
- **Dashboard:** Today's total, daily average, weekly average, latest feeding (time and amount), average per feeding and today's completed sessions, all auto-updating.
- **Charts (Recharts, interactive, real data only):**
  - Daily consumption (line; date vs. oz)
  - Weekly consumption (bar; week vs. oz)
  - Feeding distribution (bar; feeding time vs. oz)
  - Feeding duration trend (date or session vs. minutes)
- **Filters:** Last 7, 30 or 90 days, all time, or custom range, applied to Statistics, Charts and History. Today's total and today's completed sessions cards always reflect the current day in Asia/Manila regardless of the filter; all other stats and charts use the selected period.
- **History:** Completed records, newest first, grouped by consumption date with daily totals. Each shows preparation and consumption date/time, prepared, consumed and remaining oz, and duration. Only the prepared and consumed amounts are editable (timestamps are never editable); records can be deleted with confirmation. Recalculation follows edits and deletes.
- **Data:** Auto-save, restore active timers, preserve history, export to JSON or CSV, import previous exports and handle corrupted or missing data gracefully.

## Calculation rules
- **Daily total:** actual oz per calendar day, grouped by consumption date
- **Daily average:** total ÷ all calendar days in the period, including empty days (all time = earliest consumption date through today, inclusive)
- **Weekly average:** total ÷ period length in weeks, where weeks = calendar days in the period ÷ 7 (e.g. Last 7 days = 1, Last 30 days ≈ 4.29, Last 90 days ≈ 12.86). No Monday boundaries are used.
- **Per-feeding average:** total ÷ completed sessions
- **Remaining:** prepared − consumed
- **Duration:** consumed time − prepared time (elapsed time for active records is now − prepared time)
- The app timezone is fixed to **Asia/Manila** for all date grouping, "today", display and calculations. Midnight-crossing sessions must work correctly, and active records are excluded from consumption stats.

## Tech and data
- **Stack:** React, TypeScript, Vite, Tailwind CSS, Recharts, Lucide React, date-fns, Dexie.js (IndexedDB); dev-only: Vitest, React Testing Library. Configuration for Vercel only (no deployment performed by agents).
- **Architecture:** No backend or authentication; UI, data and calculation logic are separated
- **`FeedingRecord`:** `id`, `preparedAmount: number`, `consumedAmount: number | null`, `preparedAt: string`, `consumedAt: string | null`, `status: "active" | "completed"`, `createdAt: string`, `updatedAt?: string`

## Scope limits
- **Ounces only** everywhere, including storage, charts, import and export, with no other units or conversion
- No accounts, cloud or server database, device sync or healthcare integrations
- No medical advice, recommendations or diagnosis
- No automatic preparation or consumption detection
- No diaper, sleep, growth or medication tracking

## Visual design
- **Primary:** Sage `#91BFAF` (primary buttons, daily chart), Powder Blue `#A9C9E8` (secondary buttons, weekly chart), Peach `#F5D9C8` (duration chart), Lavender `#E9DDF2` (distribution chart)
- **Backgrounds:** Warm Ivory `#FAF9F6` (page), White `#FFFFFF` (cards), Soft Sage `#F0F4F1` (active feedings)
- **Text:** Deep Forest `#354A45` (headings), Muted Gray `#82918B` (body)
- **Warning/delete:** Dusty Coral `#D98E82`
- Use darker text on pastels for contrast.
- **Fonts:** Nunito Sans (headings), Inter (body; medium or semibold numbers)
- **Style:** Rounded cards (12–16px), subtle borders and shadows, generous spacing, soft buttons, clear inputs, readable chart labels and tooltips, minimal animation and decoration
- **Avoid:** Excessive gradients or glassmorphism, oversized headings, cartoons, large illustrations, saturated or competing colors and unnecessary widgets. It should be kid-friendly, not toy-like.

## Development principles
Stay within scope, put data accuracy over decoration, write reusable and maintainable components, separate logic from presentation, use TypeScript consistently, avoid unnecessary dependencies, preserve data integrity on edits and deletes, keep timers accurate, stay responsive and **add no features or technologies without approval**.