# Time rules: credited hours, flextime, vacation

How TimeLedger turns clock times into credited ("worked") hours the same way the
company time system (GFOS) does, and how the flextime and vacation balances follow
from that. Everything here is computed on the fly, never stored.

Code: `src/shared/rules/` (start at `dayComputation.ts`). All parameters come from
`settings.timeRules`, `settings.targetHcByWeekday`, `settings.flextime` and
`settings.vacation`.

## In plain language

- Only work inside the **frame time** (default 06:45-19:00) counts.
- On days with a **minimum break** (default 30 min Mon-Thu, none on Fridays), gaps
  between clock intervals count as a break only where they fall inside the **break
  window** (default 11:00-14:00). If the break taken is shorter than required, the
  missing minutes are deducted - but only from the time worked beyond **6 hours**
  (a 6 h 10 min day loses at most 10 minutes).
- Minutes are summed first, then converted: `Hc = round(minutes * 100 / 60)`.
- Holidays have a target of 0; work on a holiday is all plus.
- Vacation, sick leave and other paid absences fill the target, so they do not
  change the flextime balance. A flextime day off does not fill it, so the balance
  drops by the day's target.
- A past working day without any time data does **not** reduce the flextime balance
  (so a forgotten entry does not wreck the balance); it is flagged as `noData`.

## Rule list (`computeDay`)

1. Intervals with `end !== null` and `end > start` are used. Open intervals
   (`end === null`) are ignored and raise `openInterval`; `end <= start` raises
   `invalidInterval`. Intervals are sorted by start; overlaps raise `overlap` but are
   summed as they are.
2. Credited kinds: `office`, `homeoffice`, `paidAbsence`. `flextime` intervals are
   never credited.
3. Each credited interval is clipped to `[frameStart, frameEnd]` (null = no limit).
   `grossMin` = clipped sum, `frameCutMin` = raw sum - gross.
4. Break taken = the gaps between consecutive intervals (all kinds, unclipped),
   counting only the part inside `[breakWindowStart, breakWindowEnd]`. With
   overlapping intervals the gap is measured from the latest end so far.
5. `missing = max(0, minBreak[weekday] - breakTaken)`;
   `breakDeductMin = clamp(grossMin - breakAppliesAfter, 0, missing)`.
6. `ruleWorkedHc = minutesToHc(grossMin - breakDeductMin)`;
   `workedHc = workedOverrideHc ?? ruleWorkedHc`.
7. Holidays (from the stored holiday list): `targetHc = 0` (`scheduleHc` keeps the
   weekday value).
8. Absence: a full-day absence (`hc` omitted) covers `targetHc`, a partial one covers
   `absence.hc`. `absenceCreditHc` = covered hours for vacation / sick / otherPaid,
   0 for flextime. `vacationHc` = covered hours for vacation.
9. `flexDeltaHc = workedHc + absenceCreditHc - targetHc` - except when the day has no
   time data (no closed valid interval, no absence, no override): then 0, and a
   `noData` issue if it is a non-holiday day with target > 0 before today.
10. `allocatedHc` = sum of allocations; `unassignedHc = max(0, worked - allocated)`
    (issue `unassigned` only for days up to today); `overAllocatedHc =
    max(0, allocated - worked)` (issue `overAllocated`).

`hasData` (for the UI) is broader: any interval (even open), absence, override or
allocation.

## Balances

- **Flextime** (`flextime.ts`): `startBalanceHc` + every day's `flexDeltaHc` from
  `startDate` up to the given date + flextime adjustments dated in that span.
  `flextimeSeries` gives the end-of-day balance per day (dates before the start
  date show the start balance).
- **Vacation** (`vacation.ts`), per calendar year: entitlement + carry-over into the
  year + vacation adjustments dated in the year - taken (days up to today) - planned
  (days after today).

## Files

| File | Purpose |
| ---- | ------- |
| `rules/context.ts` | `DayContext`, `makeDayContext`, `getDayEntry`, `entriesInRange` |
| `rules/intervals.ts` | rules 1-5 (frame clipping, breaks) |
| `rules/dayComputation.ts` | `computeDay`, `DayComputed`, rules 6-10 |
| `rules/range.ts` | `computeRange` (one result per calendar day) |
| `rules/flextime.ts` | `flextimeBalance`, `flextimeSeries` |
| `rules/vacation.ts` | `vacationSummary` |

Holidays are read from `holidays.json` only. The store must call
`ensureHolidayYear` (`src/shared/calendar/holidayLookup.ts`) for every year it shows,
so that new years get the built-in Austrian calendar.
