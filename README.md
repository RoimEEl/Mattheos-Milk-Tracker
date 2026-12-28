# Mattheo's Milk Tracker

A responsive, client-side single-page app for parents to track prepared and consumed milk in ounces, with live feeding timers, statistics, history and interactive charts. All data stays on the device in IndexedDB — no backend, accounts or sync.

## Features

- **Preparation:** enter an amount in oz (fractional allowed) to start an active feeding with its own `HH:MM:SS` timer (accurate after refresh or reopening).
- **CONSUMED:** one press captures the time, stops the timer, completes the record and moves it to History.
- **Actual consumption:** defaults to prepared and can be edited later, always between 0 and the prepared amount.
- **Statistics cards:** today's total, daily average, weekly average, latest feeding, average per feeding and today's completed sessions.
- **Charts:** daily consumption, weekly consumption, feeding distribution by time of day and duration trend.
- **Filters:** last 7/30/90 days, all time or custom range, applied to Statistics, Charts and History. Today's total and today's count always reflect today in Asia/Manila.
- **History:** completed records grouped by consumption date with daily totals; edit prepared/consumed amounts or delete with confirmation.
- **Data:** automatic IndexedDB persistence, JSON/CSV export and validated import (merges by id; nothing is saved if any record is invalid).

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

## Deploying to Vercel

`vercel.json` configures the Vite build (`npm run build`, output `dist`). Import the repository in Vercel or run `vercel` with the Vercel CLI — no environment variables or backend are required.
