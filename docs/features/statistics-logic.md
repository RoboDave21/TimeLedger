# Statistics logic

Totals and chart series derived from the day computations. Code: `src/shared/stats/`.

## Range summary (`totals.ts`)

`summarizeRange(data, range, today)` returns, for an inclusive date range:

- `workedHc`, `allocatedHc`, `vacationHc`, `flexDeltaHc` - sums over all days of the
  range (future days usually contribute nothing, except planned absences).
- `targetHc`, `unassignedHc` - only days up to today, so a running month is compared
  with the target so far.
- `vacationDays`, `sickDays`, `flextimeDays` - days with that absence type on a day
  with a target (holidays/weekends are not counted; a partial absence counts as 1).
- `holidayCount` - holidays falling on a scheduled working day.
- `workedDays` (worked > 0), `homeOfficeDays` (any homeoffice interval).
- `bookedHc` - hours of booking records dated inside the range.
- `byProject` (descending by hours) and `byCategory` (category order, only
  categories with hours; projects without a known category are skipped).

## Series (`series.ts`)

`seriesByBucket(data, range, 'week' | 'month', today)` groups the range into ISO
weeks (key `2026-W34`, label `KW 34`) or calendar months (key `2026-08`, label
`Aug 2026`). The bucket range is clipped to the requested range. Each bucket has
worked, target and unassigned hours (target/unassigned up to today) and allocated
hours per category id.

## Project usage (`projectUsage.ts`)

- `projectUsage(data)` - per project: total hours, first and last date, number of
  days with an allocation, over all stored days.
- `recentProjectIds(data, before, lookbackDays)` - active projects allocated in
  `[before - lookbackDays, before)`, most recently used first; ties by hours in the
  window, then id. Used to suggest projects when adding allocation rows.
