# Time rules - decision history

## 2026-11-13 - Days without time data are flextime neutral

A past working day with no closed interval, absence or override gets
`flexDeltaHc = 0` and a `noData` issue instead of `-target`. Reason: missing entries
(e.g. not yet imported from GFOS) would otherwise make the balance look wildly wrong.
Days with only an open interval or only allocations also count as "no time data".
Consequence: days without a stored entry never change the balance, so
`flextimeBalance` only computes stored entries (fast for long ranges).

## 2026-11-13 - Holidays come only from holidays.json

`makeDayContext` uses the stored holiday list, never the built-in calendar directly,
so a holiday the user deleted stays deleted. The store must call `ensureHolidayYear`
for years it shows. Considered: falling back to the generator for missing years -
rejected because it would silently differ from what the holiday editor shows.

## 2026-11-13 - Break gaps with overlapping intervals

Gaps are measured from the latest end seen so far (not the previous interval's end),
so an interval nested inside another does not create a fake break. Overlaps are still
flagged and summed as they are, as the spec requires.

## 2026-11-13 - Vacation/sick days counted only on days with a target

In statistics, absence days on holidays or weekends are not counted, and a partial
absence counts as one day. Fractional "day" counts were considered but the hours
(`vacationHc`) already carry the exact amount.

## 2026-11-13 - The owner's four figures: Worked, Target, Absence, Overtime

The owner defined the monthly figures himself (change round 2):

- **Worked** = time actually worked. A doctor's visit (`paidAbsence` interval) is
  credited by the time system but is *not* worked time, so `workOnlyHc = workedHc -
  doctorHc`. Only Worked can be assigned to projects (`unassignedHc` /
  `overAllocatedHc` are based on it).
- **Absence** = vacation + sick leave + time off in lieu (full/partial flextime day
  plus `flextime` intervals) + doctor's visits (+ the legacy `otherPaid` type).
- **Target** = the schedule (0 on public holidays) minus Absence, not below 0.
- **Overtime** = Worked - Target = the overtime *earned*. It deliberately differs from
  the change of the flextime balance: a flextime day off shows 0 overtime, while the
  balance (`flexDeltaHc`, unchanged) still drops by the day's schedule.

All added to `DayComputed` additively; flextime balance and vacation logic are
untouched. Sums (week segment, month, range) count the target only on days with time
data, like the overtime, so Worked - Target = Overtime always adds up (same reasoning
as the earlier "overtime only on days with data" decision). Flextime and doctor's
minutes are taken after frame clipping, like credited time.
