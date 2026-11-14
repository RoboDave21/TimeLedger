# Statistics logic

Totals and chart series derived from the day computations. Code: `src/shared/stats/`.
Week-level allocations (`weekAllocations`) are included everywhere and count on their
segment start date. "Worked" means the owner's Worked (`workOnlyHc`, without
doctor's visits), see `docs/features/time-rules.md`.

## Time figures (`timeFigures.ts`)

`timeFigures(days)` sums the owner's figures over any set of computed days:
`workedHc` (workOnly), `targetHc` (effective target of days with time data),
`absenceHc` + `absenceByKind`, `overtimeHc` and `countedDays` (days with time data;
0 = nothing to show). `addTimeFigures(list)` adds several.

## Week segments and months (`segmentSummary.ts`, `allocationSummary.ts`)

`summarizeSegment(data, segment, today, booked?)` (pure core
`summarizeSegmentDays({ segment, days, entries, weekAllocations, booked })`) returns a
`SegmentSummary`: the time figures plus `dayAssignedHc`, `weekAssignedHc`,
`assignedHc`, `restHc = max(0, worked - assigned)`, `overAssignedHc = max(0, assigned
- worked)`, `sharePct` (assigned / worked, whole percent, null without worked hours),
`byProject` (`{ projectId, dayHc, weekHc, totalHc }`, total descending), `bookedHc`
(both scopes) and `booking` (`segmentBookingStatus`).

`combineSegments(list)` adds segments into a `PeriodSummary` (rest and over-assigned
are summed per segment; `fullyBooked` when every segment with hours or bookings is
`booked`). `summarizeMonth(data, year, month, today)` = the calendar month's segments
plus their combination. `monthMark(summary)` -> `booked` / `open` / `none`.

## Any range by segments (`rangeSegments.ts`)

`segmentsInRange(range)` cuts any date range into week segments (a calendar month gives
exactly `weekSegmentsOfMonth`; a segment cut by the range keeps only the range's
days). `summarizeRangeSegments(data, range, today, booked?)` computes the range once
and returns `{ days, segments }` with a `SegmentSummary` per segment; a segment cut at
the range start does not own its week-level hours (they belong to the period with the
segment start). `combineSegments(segments)` then gives the same figures as the month
panel for any range (used by the Insights screen).

## Weekday averages (`weekdayAverages.ts`)

`weekdayAverages(days, scheduleByWeekday)`: per weekday the number of normal working
days (worked hours, no absence of any kind, no holiday), their worked hours, the
average (whole Hc) and the weekday's schedule. Saturday / Sunday only when scheduled
or worked.

## Fill the rest and "Like last week" (`fill.ts`, `likeLastWeek.ts`)

- `fillDayAmount(data, date, today)` = min(the day's own rest, its segment's rest):
  filling a day never pushes the segment over its worked hours.
  `fillWeekAmount(data, segmentStart, today)` = the segment's rest.
- `likeLastWeekSource(data, segment, today)`: hours per active project in the
  previous ISO week as a whole (day + week-level hours) and its worked hours.
  `planLikeLastWeek({ previousByProject, previousWorkedHc, thisWorkedHc, capHc })`:
  each project's share x this segment's worked hours, rounded to 0.25 h
  (`roundToStep`), biggest first, never more than `capHc` in total (the caller passes
  worked - day allocations); without worked hours last week the allocated sum is the
  base. The result is week-level hours; nothing is spread over days.

## Range summary (`totals.ts`)

`summarizeRange(data, range, today)` returns, for an inclusive date range:

- `workedHc` (owner's Worked), `creditedHc` (credited by the time rules, incl.
  doctor's visits), `vacationHc`, `flexDeltaHc` - sums over all days of the range
  (future days usually contribute nothing, except planned absences).
- `allocatedHc` - day allocations plus week-level hours dated in the range.
- `time` - the owner's figures (`timeFigures`).
- `targetHc` - schedule target of days up to today, so a running month is compared
  with the target so far.
- `unassignedHc` - rest per week segment of days up to today (see
  `docs/features/booking-logic.md`, period totals).
- `vacationDays`, `sickDays`, `flextimeDays` - days with that absence type on a day
  with a target (holidays/weekends are not counted; a partial absence counts as 1).
- `holidayCount` - holidays falling on a scheduled working day.
- `workedDays` (Worked > 0), `homeOfficeDays` (any homeoffice interval).
- `bookedHc` - hours of booking records dated inside the range (both scopes).
- `byProject` (descending by hours) and `byCategory` (category order, only
  categories with hours; projects without a known category are skipped).

## Series (`series.ts`)

`seriesByBucket(data, range, 'week' | 'month', today)` groups the range into ISO
weeks (key `2026-W34`, label `KW 34`) or calendar months (key `2026-08`, label
`Aug 2026`). The bucket range is clipped to the requested range. Each bucket has
worked, target and unassigned hours (target/unassigned up to today) and allocated
hours per category id (week-level hours in the bucket of their segment start).

## Project usage (`projectUsage.ts`)

- `projectUsage(data, range?)` - per project: total hours, first and last date, number of
  dates with an allocation, over all stored days and week-level hours (a segment
  start counts as a date); with `range` only dates inside it.
- `recentProjectIds(data, before, lookbackDays)` - active projects allocated (day or
  week-level) in
  `[before - lookbackDays, before)`, most recently used first; ties by hours in the
  window, then id. Used to suggest projects when adding allocation rows.

## Uncredited time (`uncreditedTime.ts`)

`collectUncredited(days, intervalsOf)` / `uncreditedOf(data, days)`: the days of a set
of computed days with uncredited time (work outside the frame time, not credited;
`DayComputed.uncreditedMin` > 0, so days with hours entered by hand are left out), by
date, each with its clocked work intervals, cut pieces, minutes and hours; the total
is the sum of the days' hours. Used by the Timesheet month panel and Insights. Rules:
`docs/features/time-rules.md` ("Uncredited time").
