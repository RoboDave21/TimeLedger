# Time rules: credited hours, flextime, vacation

How TimeLedger turns clock times into credited ("worked") hours the same way the
company time system (GFOS) does, and how the flextime and vacation balances follow
from that. Everything here is computed on the fly, never stored.

Code: `src/shared/rules/` (start at `dayComputation.ts`). All parameters come from
`settings.timeRules`, `settings.targetHcByWeekday`, `settings.flextime` and
`settings.vacation`.

## In plain language

- Only work inside the **frame time** (default 06:45-19:00) counts. What is cut off is
  collected as **uncredited time** (below) - the owner can raise it with HR.
- On days with a **minimum break** (default 30 min Mon-Thu, none on Fridays), gaps
  between clock intervals count as a break only where they fall inside the **break
  window** (default 11:30-13:30). If the break taken is shorter than required, the
  missing minutes are deducted - but only from the time worked beyond **6 hours**
  (a 6 h 10 min day loses at most 10 minutes).
- Minutes are summed first, then converted: `Hc = round(minutes * 100 / 60)`.
- Holidays have a target of 0; work on a holiday is all plus. Which days are holidays:
  see "Which days are free" below.
- Vacation, sick leave and other paid absences fill the target, so they do not
  change the flextime balance. A flextime day off does not fill it, so the balance
  drops by the day's target.
- A past working day without any time data does **not** reduce the flextime balance
  (so a forgotten entry does not wreck the balance); it is flagged as `noData`.
- **Core time** (default Mon-Thu 08:30-11:30 and 13:30-16:00, Fri 08:30-12:00) is
  information only: a day that leaves part of it open gets a quiet hint.
- The owner may **credit anyway** what a rule took on one day (time before the frame
  start, after the frame end, the break deduction): all of it or only part. See
  "Credited by you" below. A SAP time statement for that day replaces it.

## Worked, Target, Absence, Overtime (the owner's figures)

These four figures are what the timesheet shows. They are the owner's own definition
and differ on purpose from the flextime balance:

- **Worked** - time actually worked. A doctor's visit (interval kind `paidAbsence`,
  shown as "Doctor's visit") is credited by the time system, but it is *not* worked
  time. Worked = credited hours - doctor's visits. Only Worked can be assigned to
  projects.
- **Absence** - vacation + sick leave (whole day, part of a day as hours, or
  `vacation` / `sick` intervals) + time off in lieu (a flextime day off, part of
  one, or `flextime` intervals) + doctor's visits + short-time work (a whole day of
  "Kurzarbeit") (+ the old "other paid leave"). A whole day of training is **not**
  an absence: its target counts as worked (see "Business trip, travel, training,
  short-time work" below).
- **Target** - the scheduled working time of the day (0 on public holidays) minus the
  absences, never below 0.
- **Overtime** - Worked - Target: the overtime *earned*. A day without any time data
  counts 0.

How this differs from the flextime balance: a flextime day off covers the whole
target, so its **Overtime is 0**, while the **flextime balance still drops** by the
day's schedule (that is what "time off in lieu" uses up). On all other days the two
are equal: vacation, sick leave and doctor's visits are neutral for both.

| Day | Worked | Absence | Target | Overtime | Flextime change |
| --- | ------ | ------- | ------ | -------- | --------------- |
| Mon, 8.13 h worked | 8.13 | 0 | 8.5 | -0.37 | -0.37 |
| Mon, vacation | 0 | 8.5 | 0 | 0 | 0 |
| Mon, flextime day off | 0 | 8.5 | 0 | 0 | **-8.5** |
| Mon, 4 h work + 4.5 h flextime interval | 4 | 4.5 | 4 | 0 | **-4.5** |
| Mon, 8.5 h incl. 2 h doctor's visit | 6.5 | 2 | 6.5 | 0 | 0 |
| Mon, 07:45-12:00 office + 12:00-16:15 vacation interval | 4.25 | 4.25 | 4.25 | 0 | 0 |
| Mon, whole day of training | 8.5 | 0 | 8.5 | 0 | 0 |
| Mon, whole day of short-time work | 0 | 8.5 | 0 | 0 | **-8.5** |
| Holiday, 2 h worked | 2 | 0 | 0 | +2 | +2 |

When figures are summed (week, month, any range), the target counts only days with
time data - like the overtime - so Worked - Target = Overtime always adds up.

## Rule list (`computeDay`)

1. Intervals with `end !== null` and `end > start` are used. Open intervals
   (`end === null`) are ignored and raise `openInterval`; `end <= start` raises
   `invalidInterval`. Intervals are sorted by start; overlaps raise `overlap` but are
   summed as they are.
2. Credited kinds: the kinds of work `office`, `homeoffice`, `businessTrip`,
   `passiveTravel`, `training` (all five count the same; `isWorkKind`), and
   `paidAbsence`. `flextime` intervals are never credited. `vacation` and `sick` intervals are not worked time either: they
   are counted as absence hours in rule 8.
3. Each credited interval is clipped to `[frameStart, frameEnd]` (null = no limit).
   `grossMin` = clipped sum. The parts cut off are kept as `frameCutPieces` (one or two
   per interval, sorted); `frameCutMin` = their length (= raw sum - gross).
4. Break taken = the gaps between consecutive intervals (all kinds, unclipped),
   counting only the part inside `[breakWindowStart, breakWindowEnd]`. With
   overlapping intervals the gap is measured from the latest end so far.
5. `missing = max(0, minBreak[weekday] - breakTaken)`;
   `breakDeductMin = clamp(grossMin - breakAppliesAfter, 0, missing)`.
6. `ruleWorkedHc = minutesToHc(grossMin - breakDeductMin) + trainingDayHc`, where
   `trainingDayHc` = what a whole day of training covers (its target, or `hc` if one
   were stored) and 0 otherwise; `workedHc = workedOverrideHc ?? ruleWorkedHc +
   manualCreditHc` (time credited by hand, "Credited by you" below; 0 when the day
   has an override).
7. Holidays (from the stored holiday list): `targetHc = 0` (`scheduleHc` keeps the
   weekday value).
8. Absence: a full-day absence (`hc` omitted) covers `targetHc`, a partial one covers
   `absence.hc`. `absenceCreditHc` = covered hours for vacation / sick / otherPaid,
   0 for flextime and short-time work (they cost flextime), 0 for training (counted
   as worked in rule 6), **plus** the hours of `vacation` and `sick` intervals.
   `vacationHc` = covered hours for vacation plus the hours of `vacation` intervals.
   See "Vacation and sick as clock time" below.
9. `flexDeltaHc = workedHc + absenceCreditHc - targetHc` - except when the day has no
   time data (no closed valid interval, no absence, no override): then 0, and a
   `noData` issue if it is a non-holiday day with target > 0 before today.
10. `allocatedHc` = sum of the day's allocations; `unassignedHc = max(0, workOnly -
    allocated)` (issue `unassigned` only for days up to today); `overAllocatedHc =
    max(0, allocated - workOnly)` (issue `overAllocated`). Week-level hours
    (`weekAllocations`) are not tied to a day and do not change these; see the
    segment summary in `docs/features/statistics-logic.md`.
11. The owner's figures: `doctorHc` = credited minutes of `paidAbsence` intervals after
    frame clipping, as hours; `workOnlyHc = max(0, workedHc - doctorHc)`;
    `absenceByKind` = `{ vacation, sick, flextimeOff, doctor, other, shortTime }` (full-day
    absences cover `targetHc`, partial ones their `hc`; `vacation` / `sick` add the
    hours of their intervals; `flextimeOff` adds the
    frame-clipped minutes of `flextime` intervals; `other` = `otherPaid`;
    `shortTime` = a short-time work day; training is in none of them);
    `absenceHc` = their sum; `effectiveTargetHc = max(0, targetHc - absenceHc)`;
    `overtimeHc = workOnlyHc - effectiveTargetHc`, 0 when the day has no time data
    (`hasTimeData` = closed valid interval, absence or override).

`hasData` (for the UI) is broader: any interval (even open), absence, override or
allocation.

Two more fields are information only and change no figure:

12. `uncreditedMin` = `frameCutMin` minus the frame minutes credited by hand, 0 when
    `workedOverrideHc` is set (see below).
13. `coreGaps` = the parts of the weekday's core time windows not covered by any closed
    interval (`coreTime.ts`, see below).

## Business trip, travel, training, short-time work

Old SAP statements label stampings "Dienstreise", "Passive RZ" (passive travel
time: on the train, as a passenger) and "Seminar/Ku" (training), and whole days of
short-time work ("Kurzarbeit", 2020) and training. SAP credits all of these
stampings as normal work (checked on the owner's statements), so TimeLedger does
the same; their own kinds only show *where* the time was spent.

| What | Stored as | Counts |
| ---- | --------- | ------ |
| Business trip, passive travel time, training as clock time | interval kinds `businessTrip`, `passiveTravel`, `training` | exactly like `office`: credited, frame time and break rule apply, uncredited time collected, core time covered, assignable to projects (`isWorkKind`). `DayComputed.businessTrip` (business trip or passive travel) and `training` flag the day for the badges and Insights. Passive travel stays a stored kind (the SAP check needs it) but is never offered as a choice: the app shows it as a business trip (`docs/features/timesheet.md`, "The labels of a day") |
| Whole day of training ("Schulung, ganzer Tag") | `absence: { type: 'training' }` | its target counts as **worked** (`trainingDayHc`, rule 6): Worked = target, Overtime 0, flextime change 0, the hours stay in the rest on the cost center until assigned to a project. On a holiday or weekend (target 0) it counts 0. Not an absence (no Absence hours, no core-time hint) |
| Whole day of short-time work ("Kurzarbeit") | `absence: { type: 'shortTime' }` | like a flextime day off: nothing credited, the flextime balance drops by the day's target, Overtime 0; Absence hours of its own kind (`absenceByKind.shortTime`) |

Why a whole day of training is stored as an `absence` although it is worked time:
it is a whole-day answer to "What was this day?" like vacation, so it shares the
switching rules (never delete times silently), "several days" and "take absence
from SAP". Unlike the absences it keeps the day's project hours (they fit worked
hours): `hasWorkEntries(entry, 'training')` looks only at clock times. See
`docs/history/time-rules.md` (2026-11-25).

## Vacation and sick as clock time

Part of a day as vacation or sick leave can be entered in two ways: as hours (a
part-day absence, `absence.hc`, e.g. through "Enter as vacation" of the
missing-hours note) or as a clock-time line of kind `vacation` / `sick`
("12:00-16:15 Vacation"; also what "Take times from SAP" writes for a stamping
labelled "Urlaub" / "Krank..."). Both count the same; the interval's length counts
in full (`minutesToHc` of its minutes per kind and day). The choices:

| Question | Vacation / sick interval | Same as |
| -------- | ------------------------ | ------- |
| Fills the target, flextime neutral | yes: `absenceCreditHc` and `absenceByKind` include it, `flexDeltaHc` unchanged | partial absence |
| Vacation account | a vacation interval counts as taken (up to today) or planned (later), in its vacation year; it lowers "Resturlaub" (`vacationRemainingAt`) | partial vacation |
| Sick | credited, consumes nothing | partial sick leave |
| Worked time / project hours | no: not in `grossMin`, not in Worked, cannot be assigned, never in a project's "rest" | partial absence |
| Frame time | not clipped, never uncredited time (like a partial absence, which has no clock times) | partial absence |
| Break rule | not work: it never makes the day longer than `breakAppliesAfter`. Like every recorded interval it is not a gap, so it is no break either (rule 4 is unchanged) | doctor's visit / flextime interval |
| Core time | covers core time, like any recorded interval (a part-day *absence* in hours switches the hint off for the day) | doctor's visit |
| Counted days (Insights "Vacation days", sick days) | a day with a vacation / sick interval counts as one, like a partial absence | partial absence |
| Badges, tooltips, Absence breakdown | "Vacation" / "Sick" badge; the tooltip names the interval ("12:00-16:15 Vacation"); hours in the Vacation / Sick line | absence of that kind |
| Week line of an off week | a day whose target is filled by vacation / sick intervals counts as a vacation / sick day | whole-day absence |

Never twice: both forms may exist on one day; then their hours add up (each hour
counted once). The missing-hours note already counts the intervals, so it offers
only what is still missing. Taking SAP's times or kinds removes a part-day vacation
/ sick absence (hours) when the day's intervals now hold that kind as clock time
(`withoutReplacedAbsence`, `docs/features/sap-statement-check.md`).

## Uncredited time ("Gestrichene Zeit")

Work clocked before the frame start or after the frame end (credited kinds only:
office, home office, business trip, passive travel time, training, doctor's visit -
exactly what rule 3 clips) is not credited by
the time system. The owner may contest it with HR, so the app collects it:

- **Per day:** `frameCutPieces` (e.g. 06:20-06:45, 19:00-19:40) and `uncreditedMin`.
- **Settled days:** a day with `workedOverrideHc` (the worked hours the time system
  finally credited) counts as settled: its `uncreditedMin` is 0, it is not in any
  collection, and the day panel says so, naming where the value came from
  (`workedOverrideSource`, copied to `DayComputed.overrideSource`): "Settled: the
  value was taken from the SAP time statement - not counted as uncredited time"
  (`sapStatement`), "... from the old Excel workbook ..." (`legacyExcel`), "... was
  taken over ..." (unknown: stored before the source was kept). The day panel no
  longer has a field to type this value (removed 2026-11-14); an existing value is
  shown in its result ("Taken from the SAP time statement 5.00 h") with a reset
  (which removes value and source). It is set
  by **"SAP-Wert übernehmen"** in the SAP time statement check
  (`docs/features/sap-statement-check.md`): `workedOverrideHc = SAP's credited time
  ("Ist.Z.") - absenceCreditHc`, so Worked + credited absences equal what SAP
  credited. It stays in every calculation. Where it differs from the rules the day
  is marked and names the reason ("Days with SAP's value" below).
- **Per period:** `collectUncredited(days, intervalsOf)` / `uncreditedOf(data, days)` in
  `@shared/stats` (`uncreditedTime.ts`): the days with uncredited time by date, each
  with its clocked work intervals, the cut pieces (touching pieces joined), the minutes
  and the hours (`minutesToHc` per day); the total is the **sum of the days' hours**
  (`totalHc`, also shown by the month panel link and Insights) and the sum of the
  minutes (`totalMin`). The list shows each day in minutes ("25 min") and the total in
  both notations, "50 min (0.84 h)": the hours are rounded per day, so they can be a
  hundredth off the minutes converted at once - hence brackets, not "=". The Timesheet's month panel, Insights and
  the day panel all read these same fields of `DayComputed` - one computation.
- **Against SAP:** the SAP time statement check compares the period's uncredited time
  with SAP's cut, derived from its "Ist.o.pRZ" column (worked time without the frame
  cut and without credited absences); settled days are left out on both sides. See
  `docs/features/sap-statement-check.md`.
- It is never mixed with the **break deduction**: that is normal, cannot be contested
  and is never called "uncredited" / "gestrichen".

## Credited by you ("Von dir angerechnet")

The owner can credit, on one day, time a rule took away: work before the frame start,
work after the frame end, the break deduction. The day panel's rule notes carry the
links ("Credit anyway" = all of it, "Other value…" = only part, 0 up to what the rule
took); the "Uncredited time" list has "Credit" per day (both frame edges at once).

- **Stored** per rule on the day, in minutes: `DayEntry.manualCredit =
  { frameStart?, frameEnd?, break? }`, each `'all'` or a whole number of minutes.
  `'all'` follows later clock edits (it always credits what the rule takes now); a
  number never credits more than the rule takes now (`appliedCredit` caps it).
  Typing the full amount stores `'all'`; 0 or "take back" removes the rule's entry,
  and an empty object is left out of the day (`withRuleCredit`).
- **Computed** (`rules/manualCredit.ts`, in `computeDay`): `ruleTaken` splits the
  cut pieces into before the frame start / after the frame end and adds the break
  deduction (`ruleTakenMin`); `manualCreditByRule` = what is credited of each,
  `manualCreditMin` their sum. The minutes join the day's minutes before the one
  conversion to hours: `manualCreditHc = minutesToHc(grossMin - breakDeductMin +
  manualCreditMin) + trainingDayHc - ruleWorkedHc`, so Worked = what the time system
  would credit with those minutes. `ruleWorkedHc` stays the rules' value.
- **Counts everywhere:** Worked, overtime, flextime, the work-only hours (booking
  rest) all read `workedHc`, so they include it. Uncredited time drops by the frame
  minutes credited (`uncreditedMin`); the "Uncredited time" list still shows a day
  whose cut is fully credited (with "✎ credited 25 min" and "take back").
- **Override wins:** a day with a taken-over value (`workedOverrideHc`) ignores the
  credit; taking a SAP value (one day, all days, or the silent confirmation below)
  removes it from the day (`takeValueEntry`). A whole-day absence removes it too.
- **Shown:** the day panel's result keeps the rule's deduction and adds the line
  "Credited by you + 30 min"; Worked's sub-line reads "credited by you · by your
  rules 8.92 h"; the note says "30 min before 06:45 - credited by you" with "Other
  value…" and "take back". The week view's day head gets a quiet pencil mark
  (no coloured background); the month panel a line "Credited by you +0.66 h" that
  opens the list of days (`stats/manualCredits.ts`, `collectManualCredits`).
- **Against SAP** (`docs/features/sap-statement-check.md`): when SAP credits the
  same as the rules plus the credit, the check silently takes SAP's value (the SAP
  mark replaces the pencil). When SAP credits differently, the day is listed ("You
  credited 25 min by hand - SAP credited 0.42 h less") with "Take SAP value"; until
  then the hand value stays.

## Core time ("Kernzeit")

`settings.timeRules.coreTimeByWeekday`: up to 3 windows per weekday, Monday first
(default Mon-Thu 08:30-11:30 and 13:30-16:00, Fri 08:30-12:00, weekend none). Missing
in an older `settings.json`, it gets the default on load (settings are deep-merged over
the defaults).

A day gets the hint (`coreGaps` not empty) when all of this holds: it has closed
clocked intervals and none without an end (a running day gets no hint), its target is
above 0 (not a public holiday, not a day without schedule), it has no absence (whole
or partial), and some part of a core window is covered by no interval of any kind -
office, home office, doctor's visit, vacation, sick and a recorded flextime interval all cover (a
flextime interval is the legitimate way to be away). Violating core time only means
the time system deducts flextime for it; the app shows it quietly and counts nothing.

## Balances

- **Flextime** (`flextime.ts`): `startBalanceHc` + every day's `flexDeltaHc` from
  `startDate` up to the given date + flextime adjustments dated in that span -
  the **monthly payouts** booked in that span. `flextimeSeries` gives the
  end-of-day balance per day (dates before the start date show the start balance);
  both use the same payout list, so the top-bar chip, Settings and Insights agree.
- **Monthly payout** (`flextimePayout.ts`, `settings.flextime.payouts`): an
  overtime arrangement takes a fixed number of hours off the flextime account at
  the end of every month and pays them out (SAP books it as "Umbuchung: GLZ-Saldo
  10,00-" on the last day of the month). Rows `{ fromMonth: 'YYYY-MM', hcPerMonth }`:
  a row applies from its month until the next row's month; 0 h stops the payout;
  empty list = no payout (default). The payout of a month is taken off at its last
  calendar day (also on a weekend), only on or after the flextime start date, so
  today's balance contains a month's payout only once that month end is reached.
  Invalid rows of a damaged file are ignored (`cleanPayouts`). **Months without
  payout** (`settings.flextime.payoutSkips`, 'YYYY-MM' list, default `[]`; invalid
  entries ignored by `cleanPayoutSkips`): a month in which nothing was paid out -
  nothing is taken off at its end; the rows stay as they are (`payoutsBetween`
  skips it, so the balance, the series and the SAP check all follow).
  `monthPayout(flextime, month)` names one month end's payout (hours, skipped or
  not; null when no row with hours covers it or it lies before the start date) for
  the Timesheet month panel and Settings. Like a correction,
  the payout is **not** part of any day's `flexDeltaHc` or of the period figures
  (Worked / Target / Overtime, `totals.flexDeltaHc`): those describe the days
  worked; only the balance includes it.
- **Vacation year** (`vacationYear.ts`, `settings.vacation.yearStart`): the
  vacation year runs from its start day (day + month, default 1 January; it
  differs per employee, usually the entry date) to the day before the next start
  day. With 1 September: 1 Sep 2026 - 31 Aug 2027. The yearly entitlement is
  granted in full on the start day (no pro-rating). A vacation year is named by
  the calendar year it **starts** in; that is also the key of its carry-over
  (`carryOverHcByYear["2026"]` = carry-over into the vacation year starting in
  2026). With the default 1 January this is exactly the calendar year, so data
  stored before the setting existed means the same. 29 February is not allowed as
  a start (it would not exist in three of four years); a missing or invalid stored
  value counts as 1 January (`vacationYearStart`).
- **Vacation** (`vacation.ts`), per vacation year: entitlement + carry-over into the
  vacation year + vacation adjustments dated in it - taken (days up to today) -
  planned (days after today) (`vacationSummary(data, startYear)`,
  `vacationSummaryAt(data, date)` for the vacation year containing a date).
  `vacationRemainingAt(date)` counts from the start of the vacation year containing
  `date` up to `date` (later planned days not included) - the SAP check compares it
  with "Resturlaub". The carry-over is a stored value, never computed from the year
  before. The top-bar Vacation chip, Settings > Vacation and the SAP check all use
  the vacation year containing today (or the period end).

## Files

| File | Purpose |
| ---- | ------- |
| `rules/context.ts` | `DayContext`, `makeDayContext`, `getDayEntry`, `entriesInRange`, `getWeekAllocations`, `weekAllocationsInRange` |
| `rules/intervals.ts` | rules 1-5 (frame clipping incl. the cut pieces, breaks), `isWorkKind`, `isCreditedKind` |
| `rules/clockRanges.ts` | spans of a day: parts outside the frame, joining touching pieces, uncovered parts of a window |
| `rules/coreTime.ts` | `coreTimeGaps` (core time not covered; rule 13) |
| `rules/dayComputation.ts` | `computeDay`, rules 6-13 |
| `rules/dayComputed.ts` | the `DayComputed` and `DayIssue` types |
| `rules/manualCredit.ts` | time credited by hand: `ruleTaken`, `appliedCredit`, `withRuleCredit`, `isCreditAmount` (+ `manualCredit.test.ts`) |
| `stats/manualCredits.ts` | days with time credited by hand of a period (`collectManualCredits`) |
| `rules/newKinds.test.ts` | business trip / passive travel / training intervals, whole days of training and short-time work, their counts |
| `stats/uncreditedTime.ts` | uncredited time of a period (`collectUncredited`, `uncreditedOf`, `clockedWork`) |
| `rules/creditReason.ts` | why SAP credited a day differently (`findCreditReason`, `creditedWith`, `CreditReason`); also used by the SAP check and `npm run analyze:sap` |
| `stats/sapDifferences.ts` | days with SAP's value that differs from the rules (`sapDifferenceOf`, `collectSapDifferences`, `sapDifferencesOf`; + test) |
| `rules/absenceFigures.ts` | `absenceByKind`, `sumAbsence`, `addAbsence` (rule 11) |
| `rules/range.ts` | `computeRange` (one result per calendar day) |
| `rules/flextime.ts` | `flextimeBalance`, `flextimeSeries` |
| `rules/flextimePayout.ts` | monthly payout: `payoutsBetween`, `payoutOfMonth`, `monthPayout`, `cleanPayouts`, `cleanPayoutSkips`, `withPayoutSkip`, `MAX_PAYOUT_HC` (+ test) |
| `rules/vacation.ts` | `vacationSummary`, `vacationSummaryAt`, `vacationRemainingAt`, `MAX_VACATION_HC` |
| `rules/vacationYear.ts` | vacation year: `vacationYearStart`, `isValidYearStart`, `vacationYearOf`, `vacationYearRange` (+ `vacationYear.test.ts`) |

Holidays are read from `holidays.json`. The store generates every year it shows or
that gets data (`ensureHolidayYear` / `withHolidayYears`): on load, when a screen shows
a year, and in the same undo step as a Times area import or GFOS days
(`applyDayEntries`), so the public holidays of imported earlier years count at once.
As a safety net the day rules fall back to the generated list for a year that has no
stored list at all (`holidayMap(doc, companyDays)` in
`src/shared/calendar/holidayLookup.ts`, used by `makeDayContext`): Insights, SAP
Booking and every other range see public holidays in any year. A stored year (also an
edited or empty one) is always taken as it is.

## Which days are free

One rule for the whole app (`src/shared/calendar/companyDays.ts`, edits in
`holidayEdits.ts`):

- The **13 statutory holidays** (Arbeitsruhegesetz) are always free, for everyone in
  Austria: 1 Jan, 6 Jan, Easter Monday, 1 May, Ascension, Whit Monday, Corpus
  Christi, 15 Aug, 26 Oct, 1 Nov, 8 Dec, 25 Dec, 26 Dec. They cannot be removed;
  a stored year that lacks one (removed in an older version) gets it back when the
  data is loaded (`withStatutoryHolidays` in `withHolidayYears`). Good Friday is not
  a general holiday since 2019; patron saints' days of the federal states are not
  statutory either - the user adds them as own days if the company gives them off.
- **24 and 31 December** are working days by law; collective agreements and
  companies usually give them off. `settings.companyDays` holds a switch per day
  (default on, for every year) and `exceptions`: single years set on their own
  (`{ date, free, fromSap }` - by the SAP import "laut SAP", or by hand). A year
  without a stored list gets its exception, else the switch.
- **Own days** (company days, patron saint, ...) are stored per year.

`holidays.json` stays the **effective list** every screen reads (target per day,
Timesheet holiday tint, Insights, the SAP check, the import of old years); every
change keeps it true to the rule: a switch rewrites all stored years except those
set on their own; removing 24 / 31 Dec of one year (or the SAP import showing it as
a working day) records that year; reset of a year regenerates it with the switches.
The list decides for a stored year: an old list without 24 Dec (switch on, nothing
recorded) is read as "2019: Arbeitstag" and is recorded as such the moment a switch
is flipped, so switching never brings back a day the user or SAP took away.

## Days with SAP's value ("Von SAP anders angerechnet")

For the past, SAP's credited value is binding: a day keeps a taken-over worked
value (`workedOverrideHc` with `workedOverrideSource: 'sapStatement'`, set by "SAP-Wert
übernehmen" in the SAP check and later by the import of old statements). When that
value differs from what the rules credit (more than 0,01 h), the day says why, in
plain words, and can be reset to the rules (day panel). One explanation is used
everywhere (Timesheet mark and day panel, month panel, Insights, Check, the history
analysis command):

- **The reason search** (`rules/creditReason.ts`, `findCreditReason`): the day's
  intervals are credited again with one rule changed at a time; the first variant
  that credits exactly SAP's value (worked + credited absences, 0,01 h tolerance)
  names the reason. Order: core time (SAP's core-time violation of that day equals the
  gap) - no cut after the frame end - no cut before the frame start - break (no break
  rule; the full missing break without the 6 h limit; every gap counted as a break) -
  the frame end moved (later up to 4 h; earlier up to 2 h, only on a day stamped
  beyond the end or within 30 minutes of it) - the same for the frame start - break
  once more (no gap counted as a break: a short break ignored, the whole minimum
  deducted) - else "unknown". Credited time never falls when the frame grows, so a
  moved edge is found by halving the range (a few computations, not hundreds).
- **Result in figures** (`CreditReason`): `frameEnd` / `frameStart` with the rule's
  time and the minutes cut there by SAP and by the rules; `break` with SAP's and the
  rules' deduction in minutes; `coreTime` with the hours; `frameCut` (only in the SAP
  check: no variant fits, but the statement's "Ist.o.pRZ" shows SAP cut another amount
  outside the frame time, edge unknown); `unknown`.
- **Core time can only be known from the statement.** When "SAP-Wert übernehmen" runs
  and the check found SAP's core-time violation to be the reason, the day also stores
  `workedOverrideCoreTimeHc` (only together with the value; reset, a whole-day
  absence and "Clear day" remove it). Every other reason is computed live from the
  current rules, so changing a rule changes the sentence.
- **Per day / period** (`stats/sapDifferences.ts`): `sapDifferenceOf(day, entry, ctx)`
  (rules' value `ruleWorkedHc`, SAP's value `workedHc`, the difference SAP - rules,
  the reason; null for any other day), `collectSapDifferences` / `sapDifferencesOf`
  (the days of a period by date, the total of the differences). Values from the old
  Excel workbook or of unknown source are never included.
- The sentences (German / English in `i18n/*/sapDiff.ts`, built by
  `common/SapDifference/sapDiffText.ts`): "SAP hat nach 19:00 nicht gestrichen: +0,40 h"
  (or "… mehr / weniger gestrichen"), "SAP hat vor 06:45 nicht gestrichen: +0,08 h",
  "SAP hat 30 min Pause abgezogen, die Regeln nur 15 min: −0,25 h", "SAP hat 0,18 h
  wegen einer Kernzeitverletzung abgezogen", "SAP hat 0,25 h mehr angerechnet - der
  Grund ist nicht erkennbar". Times from the user's settings.
- Such a day still counts as settled for uncredited time (`uncreditedMin` 0).
