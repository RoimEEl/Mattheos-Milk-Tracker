# Breastmilk sessions — design

## Intent
Add breastmilk feeding sessions alongside formula bottles. Breastmilk sessions are started with "Begin breastmilk", ended with "End", and their consumed ounces are entered manually after ending. Timers, durations, statistics, history grouping, filters and charts are automatic and include both feeding types.

## Decisions
- **Data:** `FeedingRecord` gains `type: 'formula' | 'breastmilk'` (missing type in old data/exports normalizes to `formula`). Breastmilk records use `preparedAmount: null`, `preparedAt` = start time. New status `pending`: on End, `consumedAt` is captured immediately and the record becomes `pending` with `consumedAmount: null`; it survives refresh and is excluded from stats until the oz is entered, which sets status `completed`.
- **Validation:** formula rules unchanged. Breastmilk completed: consumed oz finite and ≥ 0 (fractional, no upper bound), `consumedAt ≥ preparedAt`. Pending is only valid for breastmilk.
- **UI:** Preparation gets a "Begin breastmilk" action. Active cards for breastmilk show a live timer and End; pending cards show the ended duration and an inline consumed-oz form with Save. History shows a type badge, breastmilk rows use Started/Ended/Consumed/Duration, and editing breastmilk changes consumed oz only.
- **Statistics:** totals, averages, session counts and latest feeding combine both types; card hints show the formula/breastmilk split. Today cards stay fixed to today.
- **Charts:** Soft Rose `#E8B4C0` identifies breastmilk. Daily and duration charts use two lines (formula keeps its palette color); weekly and distribution charts use grouped side-by-side bars. Legends and tooltips name both series.
- **Transfer:** CSV adds an optional `type` column (old files default to formula); JSON carries `type`.
