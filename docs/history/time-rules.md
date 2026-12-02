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

## 2026-11-14 - Uncredited time and core time (information only)

The owner asked to see the time the frame time cuts off (work before 06:45 or after
19:00), per period and per day, because he can contest it with HR ("on this day I
worked longer, can we count these hours some other way") - unlike the automatic break
deduction, which he cannot contest. Decisions:

- One computation: `analyzeIntervals` now keeps the cut pieces (`frameCutPieces`);
  `frameCutMin` is their length, the day panel's note, the day-head mark and the period
  collection (`@shared/stats` `uncreditedTime.ts`) all read them.
- Only credited kinds count (office, home office, doctor's visit) - exactly what the
  frame clipping cuts today; flextime intervals are never credited, so never cut.
- A day with `workedOverrideHc` counts as settled: the owner enters there what the
  time system finally credited (e.g. approved work outside the frame). It is left out
  of the collection (`uncreditedMin` = 0) and the day panel says so, so it is not a
  silent rule.
- Period total = sum of the days' rounded hours (not minutes summed and rounded once),
  so the rows of the list add up to the total the owner reads out to HR.
- Wording: "Uncredited time" / "Gestrichene Zeit" (the owner says "gestrichen"); the
  break deduction is never called that.

Core time: the owner's core times are Mon-Thu 08:30-11:30 and 13:30-16:00, Fri
08:30-12:00. Violating them only means flextime is deducted for that time, so he asked
for "a very unobtrusive hint", not a warning. `coreTimeByWeekday` (new setting,
default on load through the settings deep-merge, no format change) and `coreGaps` on
the day: muted, no issue, not in any sum. Any interval kind covers (a recorded
flextime interval is the legitimate way to be away); days with an absence, holidays,
days without target and days still running (an interval without end) get no hint.

## 2026-11-14 - Monthly flextime payout

The owner's first real SAP time statement showed a transfer "Umbuchung: GLZ-Saldo
10,00-" on the last day of each month: his overtime arrangement takes 10 h off the
flextime account every month and pays them out. It differs per employee and may
change, so it is a setting (`settings.flextime.payouts`, rows "from month" + hours),
not a rule. Decisions:

- **No migration:** the list defaults to `[]`; older settings get it through the
  settings deep-merge on load (and the browser preview's merge). Rows that are not
  valid (bad month, negative, over 200 h) are ignored when computing, never thrown.
- **Booked on the last calendar day** of each month (also a weekend), as SAP does,
  and only on or after the flextime start date. A month's payout is in today's
  balance only once its month end is reached.
- **Balance only, not period figures:** like a flextime correction, the payout is
  not part of a day's `flexDeltaHc` nor of Worked / Target / Overtime or
  `totals.flexDeltaHc` (no screen shows a period "flextime change" today). The
  Insights flextime line and end balance use `flextimeSeries` / `flextimeBalance`,
  which both include it, so the existing agreement tests stay green.
- **A row per month, rows sorted:** a row applies until the next row; 0 h stops
  the payout. Simple to explain, and enough for "the amount can change over time".

## 2026-11-14 - Vacation year starts on a set day

The owner's SAP time statement grants the new yearly entitlement in September, on
the anniversary of his entry date, not on 1 January; the day differs per employee.
So the start of the vacation year is a setting, `settings.vacation.yearStart`
(`{ month, day }`, default 1 January). Decisions:

- **Carry-over key = the year the vacation year starts in.** With the default
  1 January that is exactly the old meaning, so stored data needs no change and
  every figure stays the same (tested). No format change: older settings get the
  default through the settings deep-merge; a broken stored value counts as 1 January.
- **29 February is not allowed** as a start: it exists in one year of four, and
  "28 Feb or 1 Mar in other years" would be a rule nobody can see. The day select
  offers 1-28 for February; the store action refuses it.
- **Granted in full on the start day**, no pro-rating of a first year, and the
  carry-over stays a stored value (no automatic carry-over from the year before):
  SAP's carry-over includes HR decisions the app cannot know; the SAP check can set
  it instead.
- **Changing the start does not convert carry-over.** "Carry-over into calendar year
  2026" and "carry-over into the vacation year starting Sep 2025" are different
  amounts with no exact conversion. The values stay under their year key; when any
  is stored, a confirm says to check them (the SAP check can set the right one).

## 2026-11-14 - Break window default 11:30-13:30

The owner's real data gives the same results for 11:00-14:00 and 11:30-13:30, so it
cannot decide; the owner says his break window is 11:30-13:30. The factory default
(and the "Reset to defaults" text) is now 11:30-13:30. Stored settings are not
changed - the owner sets his own value in Settings > Time rules. A gap that runs
past 13:30 now counts only up to 13:30 as break (a lunch 11:45-13:52 is a break of
1 h 45 min, still enough).

## 2026-11-14 - Vacation and sick as a kind of clock interval

The owner wants to enter part of a day as "12:00-16:15 Urlaub" (SAP shows it that
way). `IntervalKind` gets `vacation` and `sick`. Rule: such an interval counts
**exactly like a part-day absence of the same hours** - credited, flextime neutral,
vacation from the account (sick consumes nothing), not worked time, not frame-clipped,
not in the break rule's worked time, no project hours. Two choices where a part-day
absence (hours without clock times) gives no answer:
- **Break gaps:** a vacation / sick interval is a recorded interval like any other,
  so the time it covers is not a break (rule 4 stays "gaps between intervals of all
  kinds", as for doctor's visits and flextime intervals). Only matters when the
  vacation lies between two work intervals and the work exceeds 6 h - rare.
- **Core time:** it covers core time like a doctor's visit (a part-day absence in
  hours switches the hint off for the whole day instead).
The one-click "Enter as vacation / sick" keeps storing hours (`absence.hc`): the
missing hours are a number, and placing them on the clock would invent times (and
round hours to minutes). Both forms may exist on one day; their hours add up and the
missing-hours note counts the intervals, so nothing is counted twice. When SAP's
times or kinds are taken over and they hold the kind as clock time, a part-day
absence of that kind gives way (`withoutReplacedAbsence`).

## 2026-11-17 - Break rule confirmed by HR and by the SAP statement

HR explained the rule in writing: after 6 h the system deducts a 30 min break; a
break the employee stamps counts towards these 30 min (it is not added to them);
no break on Fridays. That matches rules 4-5; two examples are test cases in
`dayComputation.test.ts`. Open: a break stamped inside the window *after* 6 h are
already worked (e.g. out 13:00-13:30 with 6 h reached at 12:30) counts towards the
30 min in the app; the statement has no such day, so SAP's behaviour there is not
confirmed (HR's wording can be read both ways). A break after the window (e.g.
13:30-14:00) does not count, so the day then has 30 min deducted plus the stamped
30 min - as the owner expected.

The email does not mention the break window. Checked against the owner's real SAP
statement (April-October, planning chat, nothing stored): on all 99 Monday-Thursday
days without absences SAP's break deduction equals the window rule; counting every
gap as a break (no window) would be wrong on 8 days with an afternoon gap
(e.g. 16:15-16:35 does not count). On all Fridays SAP deducted nothing. So the
window stays.

## 2026-11-17 - Months without payout

The owner: from a date on, a fixed number of hours is taken off at the end of every
month (the existing payout rows), but in a single month nothing may be paid out, and
then that month must have no payout. Decisions:

- **Exceptions, not rows:** `settings.flextime.payoutSkips`, a list of 'YYYY-MM'
  months. The rows stay the automatic part; a skipped month simply has no deduction
  at its end (`payoutsBetween` leaves it out, so the balance, Insights and the SAP
  check follow). Default `[]` through the settings deep-merge, no format change;
  invalid entries are ignored, a file without the list behaves as before.
- **Switched where the owner looks:** the Timesheet's month panel shows "Payout at
  month end −10 h" for every month whose rows deduct hours, with a small action "Not
  paid out this month" / "Paid out after all" (one undo step each), and Settings >
  Flextime lists the skipped months (remove, add with month + year) under a plain
  sentence of what the rows do. Same data in both places. The month panel line is
  below the four figures, beside "Uncredited time", because that is where the
  month's flextime-related information already sits; it is not a fifth figure.
- **A future month can be skipped too** (e.g. the running month, before its end);
  the balance only changes once the month end is reached, as before.
- **SAP check:** "Cancel payout for this month" now adds the month to the list
  instead of writing a +hours flextime correction, so the month is visibly "not paid
  out" in the Timesheet and can be undone there. A skipped month is not due, so it is
  never reported as missing. Older +hours corrections in existing data are left alone
  (no migration) and still count as cancelling that month.

## 2026-11-25 - A taken-over value names its source

- The owner found "Vom Zeitsystem übernommen" confusing: the value comes from the SAP
  time statement (or the old Excel workbook), not from GFOS. The day now stores where
  it came from: `workedOverrideSource?: 'sapStatement' | 'legacyExcel'` next to
  `workedOverrideHc`, set by "SAP-Wert übernehmen" and by the old Excel import.
- **No data-format bump:** the field is optional and only stored together with a
  value (`cleanDay` drops it otherwise); a missing source means "not known" (values
  stored before), shown neutrally as "Übernommener Wert" / "Erledigt: der Wert wurde
  übernommen". An older app version simply ignores the field. Considered: guessing
  "SAP" for old values (only the SAP check set them since 2026-11-14) - rejected,
  because an old Excel import could have set them too and a wrong name is worse than
  a neutral one.
- Resetting the value, clearing the day, a whole-day absence and "take absence"
  remove the source with the value; a value set by hand (`setWorkedOverride`, no
  screen offers it now) has no source.
- The clear-day confirmation and the uncredited-time hint use a neutral wording
  ("einen übernommenen Ist-Wert", "Tage mit übernommenem Wert (aus dem
  SAP-Zeitnachweis oder der alten Excel-Datei)") - they speak about any day.

## 2026-11-25 - Business trip, passive travel time, training, short-time work

Package P1 of "old years from SAP statements" (sketch
`docs/design/old-years-import/`, section 5). The owner wants to see when he was on a
business trip, like home office today.

- **Three new interval kinds, counted like office** (`businessTrip`,
  `passiveTravel`, `training`): owner's decision "so wie SAP" - SAP credits these
  stampings as normal work with frame time and break rule (checked in his files).
  They are their own kinds only to show where the time was spent. Passive travel
  time is a kind of its own (not a note on a business trip) so the travel itself is
  visible later.
- **Whole day of training is stored as `absence: { type: 'training' }`** although it
  is worked time. Considered: a taken-over worked value (`workedOverrideHc`) -
  rejected, that field means "the time system credited something else" and settles
  uncredited time; a new field on the day - rejected, it would need its own switching,
  clearing, "several days" and SAP fix. As an `AbsenceType` it is a whole-day answer
  like vacation and reuses all of that. The rules treat it apart: its covered hours
  (the target) are added to the rule result (`trainingDayHc`), never to Absence, so
  Worked = target, Overtime 0, flextime change 0, and the hours are assignable (they
  stay in the rest until assigned - "only the target is credited and the hours mostly
  stay on the cost center"). Because they are assignable, choosing a whole day of
  training keeps the day's project hours; only clock times make it ask first.
- **Short-time work is `absence: { type: 'shortTime' }`**, counted like a flextime
  day off (nothing credited, flextime minus the target, Overtime 0) but with its own
  Absence kind (`absenceByKind.shortTime`) so the owner's figures name it. Tone
  `flextime` (it costs flextime), always with its name.
- **No data-format bump:** new values of existing string fields. An older app
  version would show such a day oddly but not lose it; nothing is migrated.
- **SAP:** the recognised labels now give the interval kinds of the same name, so
  "take times" writes them and the comparison treats them like office / home office.
  Passive travel stampings are taken off "Ist.o.pRZ" like credited absences
  ("o.pRZ" = without passive travel time), otherwise SAP's cut is far too high on
  travel days.
- **Day menu:** "switch all work intervals" offers Office, Home office, Business
  trip, Training; passive travel time stays as it is when switching (it says how he
  travelled, not where he worked).

## 2026-11-25 - Days with SAP's value say why SAP credited differently

Decision (owner, old-years sketches section 2, variant A): for the past SAP's
credited value is binding, but every day that keeps it where it differs from the
rules is marked and names the reason in plain words, and can be reset.

- **One reason search for everything.** The rule variants of the SAP history
  analysis (`sapHistory/dayRules.ts`) moved to `rules/creditReason.ts` and now work
  on a day's intervals (a statement day's stampings become intervals first, as
  before). The analysis, the SAP check and the Timesheet use the same code, so the
  command and the app can never name different reasons. The analysis only counts the
  reason's kind; its test results are unchanged.
- **Figures, not a label.** The search returns what the sentence needs (the frame
  edge and the minutes cut there by SAP and by the rules; both break deductions; the
  core-time hours), so "nicht / weniger / mehr gestrichen" and "30 min statt 15 min"
  come from the same result.
- **A moved frame edge by halving**, not by trying every minute: credited time never
  falls when the frame grows (the break rule only takes off up to the time beyond
  6 h), so the first matching edge is found in about ten computations instead of up
  to 480. Needed because the month panel and Insights explain every such day of a
  period on each edit. Same existence result as the old loop; when two neighbouring
  minutes both lie within 0,01 h, the closer one is taken (exactly 20 min, not 21).
- **"No gap counts as a break" is tried last.** A short break that SAP ignored
  (30 min deducted where the rules deduct 15) was not among the analysis variants.
  Tried before the moved edges it took a day of the analysis tests that a moved frame
  end explains, so it comes after them; this keeps the analysis results and only
  turns former "other" days into "break".
- **Only core time is stored.** It cannot be computed from the rules (SAP's
  core-time violation is only in the statement), so "SAP-Wert übernehmen" keeps it on
  the day (`workedOverrideCoreTimeHc`) when it is the reason. Everything else is
  computed live from the current rules, so a changed rule changes the sentence and
  nothing stale is kept.
- **Old Excel values are not marked**: they mean "the old workbook had this value",
  with no statement behind it to explain.

## 2026-11-27 - Holidays of every year with data, at once

A review found that after importing earlier years (Times area file, GFOS paste) their
public holidays were missing until the next start, so each counted 8.50 h target
(up to ~100 h flextime a year). Two layers now: the import actions generate the
missing holiday years in the same undo step, and as a safety net the day rules fall
back to the generated list for a year that has no stored list at all
(`holidayMap(doc, companyDays)`, lazily per year). The fallback only covers a year
that is completely missing - a stored year, also one the user emptied, is taken as it
is, so edits and "Doch frei" stay the user's word. `holidayYearsNeeded` also counts
the years of "Whole week" hours.

## 2026-12-02 - Time credited by hand ("Credited by you")

Round Y, variant A with the owner's answers 1a-5a (`docs/design/round-y/manual-credit.html`).

- **Stored per rule on the day, not as one worked value.** `DayEntry.manualCredit =
  { frameStart?, frameEnd?, break? }`. A single "worked by hand" value would hide
  which rule the owner disagreed with, could not stay true when clock times change,
  and would look like SAP's override (which must stay clearly separate: the SAP
  check, the "SAP" mark and "reset" belong to that one). Per rule, the day panel can
  show the credit right where the rule took the time, and the month list can say
  "25 min before 06:45".
- **Minutes, not Hc.** The brief suggested Hc. The time system sums minutes and
  converts once (`minutesToHc(gross - break + credit)`); storing hours per rule and
  adding them would round twice and drift a hundredth from SAP, which would then turn
  a "SAP agrees" day into a difference. Minutes are also what the panel shows and
  what the owner types. Hours are still never stored as floating point.
- **'all' versus a number.** "Credit anyway" stores `'all'`, so the credit follows a
  later correction of the clock times (it always means "whatever this rule takes").
  "Other value…" stores minutes, capped live at what the rule takes now, so a
  shortened day never credits more than was cut. Typing the full amount stores
  `'all'`; 0 removes the entry.
- **Override wins.** A taken-over value (SAP, old Excel) ignores the credit, and
  taking a SAP value removes it from the day: SAP's value is the final word, and a
  credit left behind would come back after "reset" without the owner asking. A
  whole-day absence and "Clear day" remove it too.
- **Silent confirmation (5a) is the only change the check makes without a click.**
  When SAP credits exactly rules + credit, keeping the hand value would leave a
  pencil on a day SAP has settled. Showing the statement therefore takes SAP's value
  on those days in one undo step ("SAP confirmed your credited time") and the card
  says "n Handwerte von SAP bestätigt". Undo restores the hand credits.
- **No reason line on a hand-credited day when SAP equals the plain rules.** The
  reason search would otherwise explain the gap with the rule the owner overrode
  ("SAP cuts 25 min before 06:45") or guess from SAP's frame cut - both true but
  misleading, since the sentence above already says "you credited 25 min by hand".
  The frame-cut guess is skipped on such days for the same reason.
- **The pencil uses the clock's layout**, not the extra room the SAP mark gets in
  narrow columns: giving it that room pushed the date out of 1024 px columns.
- Not done: the import of old years from SAP statements (`sapImport`) leaves days
  with data untouched, so it neither confirms nor replaces a hand credit; Insights
  has no "Credited by you" line (its Worked already includes the credit).
