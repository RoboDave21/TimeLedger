# Booking logic (SAP)

How TimeLedger prepares the SAP time sheet: which period is booked, how hours are
summed per project, what counts as already booked and how the table is copied.
Code: `src/shared/booking/`.

**Week-level hours** (hours assigned to a project for a whole week segment, stored in
`weekAllocations` under the segment start - see `docs/features/data-storage.md`)
count as **dated on their segment start**: a period includes them exactly when it
contains that date. A week segment is the part of an ISO week inside one calendar
month, so a calendar month always contains the start of each of its segments.

## Periods (`period.ts`)

A `BookingPeriod` is `{ kind: 'day' | 'week' | 'month' | 'custom', range }`.
Weeks are ISO weeks (Monday-Sunday). `shiftPeriod` moves to the previous/next period
of the same kind; a custom range moves by its own length, or by whole months if it
covers whole calendar months.

Labels (the language setting only changes month names):

| Period | Label |
| ------ | ----- |
| day | `21.08.2026` |
| week | `KW34 August 2026` - month and year of the week's Thursday |
| month | `Oktober 2026` |
| custom, whole months | `Oktober-November 2026`, `Dezember 2026-Januar 2027` |
| custom, Monday to Friday/Sunday, more than one week | `KW34-36 2026` (`KW52 2026-KW1 2027` across ISO years) |
| any other custom range | `21.08.2026-25.08.2026` |

A custom range that equals exactly one day, week or month gets that label.

## Booking text (`text.ts`)

`settings.booking.textTemplate` with `{lastName}`, `{firstName}`, `{period}`
filled in (default `"{lastName}: {period}"` -> `Doe: Oktober 2026`). For categories
with `appendProjectNameToText` (cost-center items such as Meetings) ` - <project
name>` is appended. Line breaks in names become single spaces.
`exampleBookingText` (`textExample.ts`) builds an example with the real template for
explanations in the UI (Settings > SAP booking format), with sample names while the
profile is empty.

## Already booked (`booked.ts`, `segmentStatus.ts`)

Everything here is per **target**: a project, or one of its sub-positions
(`docs/features/projects.md` "Sub-positions"). Items, lines and warnings carry
`projectId` + optional `subPositionId`; maps are keyed by `targetKey` ("prj-x" or
"prj-x/sub-y"), so two sub-positions of one project are booked and compared apart.

Each `BookingRecord` stores per-(date, target) `items`. Besides "Mark as booked" on
the SAP Booking screen, the SAP bookings import writes records (week-level items, and
a correcting record when it replaces hours; `docs/features/sap-bookings-import.md`). Items of week-level hours
carry `scope: 'week'` and are tracked apart from a day allocation of the same project
on the same date; items without a scope (also every record written before week-level
hours existed) are day allocations. `bookedIndex` sums the items of all records per
(date, project, scope); `bookedHc(index, date, project, scope?)` and
`bookedOnDate(index, date, scope?)` read it (scope defaults to `'day'`).
Status compared with the current allocations (`compareBooked`), for a day
(`dayBookingStatus`) or for a segment's week-level hours (`weekLevelBookingStatus`):

- `none` - nothing booked for the day
- `booked` - every allocation equals its booked hours, nothing else booked
- `changed` - some project has more booked than allocated now (also when an
  allocation was removed after booking)
- `partial` - anything else (something booked, something still open)

`segmentBookingStatus(data, segment, index)` (pure core `segmentBookingStatusOf`)
covers a week segment: its days' allocations plus its week-level hours. Only parts
with hours or bookings count: `changed` if any part changed after booking, `booked`
if all match, `partial` if some are booked, else `none` (`combineBookingStatuses`).
The Timesheet shows it per week as a quiet word ("Gebucht", "Teilweise gebucht",
"Geändert"); the hours and cells behind it (booked, open, changed) are listed by
`features/timesheet/logic/weekBooking.ts` (`docs/features/timesheet.md`, "Booked in SAP").

## Aggregation (`aggregate.ts`)

`buildBooking(data, period, { onlyUnbooked }, today)`:

1. Per day and project: allocated hours (duplicate rows summed); plus, for every
   date that is a segment start, the segment's week-level hours as items with
   `scope: 'week'` (`items.ts`, `collectBookingItems`).
2. With `onlyUnbooked`, already booked hours of the same scope are subtracted. A
   negative difference produces a `bookedMoreThanAllocated` warning (with date, hours
   and `scope: 'week'` for week-level hours) and contributes nothing - SAP
   corrections are left to the user.
3. Items are summed per target into one `BookingLine` per target with hours > 0,
   sorted by category `sortIndex`, project name, then the project's own line before
   its sub-positions in their order.
4. Warnings: `missingCode` (empty receiver; the line is still included) and
   `unknownProject` (allocation to a deleted project or to a sub-position the project
   no longer has; left out of lines and items).
5. Period totals (`periodTotals.ts`: `workedHc`, `allocatedHc`, `unassignedHc`,
   `unassignedDates`; plus `alreadyBookedHc`) do not depend on `onlyUnbooked`.
   Worked is the owner's Worked (without doctor's visits). Allocated includes the
   week-level hours dated in the period. Unassigned hours count every day of the
   period, also after today (a planned whole day of training is worked time), the same
   way as the rest of a week in the Timesheet (`summarizeSegment`), and are computed
   **per week segment**: worked - day allocations - the
   segment's week-level hours (if its start is in the period), not below 0;
   `unassignedDates` lists the days with their own rest in segments that still have
   a rest.

Line fields: name = project name (+ `subPositionName` for a sub-position; the table
and "Copy for SAP" show "Project · Sub-position", `bookingLineName`), sending cost
center and activity type from the profile, receiver = project code, for a
sub-position the full receiver (code + ending, `fullReceiver`), unit `h`, personnel number from the profile, text
as above. `createBookingRecord` snapshots lines and items with the period label.

**Spelling of then** (`spellingLines.ts`, `targetLines`; projects.md "Spellings in
SAP"): the receiver is the project's spelling **in the month of the hours**
(`codeInMonth`), not today's. A period within one spelling gives one line as before.
A period that spans a change of spelling (only a free range can: SAP periods are a
month or a week, and a week counts in its Thursday's month only in the import) gives
**one line per spelling** of that target, each with `spellingRange` (the dates it
covers) and only the items of those dates; the lines' key in the table and in records
is the target plus "@" + the range's start (`lineKeyOf`). Corrections
(`correction.ts`) and the per-target aggregation (`aggregate.ts`) go through the same
function, so a correction of an old month uses the old spelling too. Old records
without `spellingRange` stay as they are.

## Corrections after booking (`correction.ts`)

`bookingDifferences(data, range, index?)` lists every (date, project, scope) in the
range whose booked hours exceed the current allocation (reduced or removed after
booking), with booked, current and difference. SAP has to be corrected by hand;
afterwards `createCorrectionRecord(data, period, differences, nowIso)` builds a
**correcting record**: an ordinary `BookingRecord` with one negative item per
difference and one negative line per (known) project, labelled with the period.
Added to the booked index it lowers the booked hours to the current values, so the
status becomes `booked` again. `isCorrectionRecord` = all items negative.

**What a correction corrects (`links.ts`).** Since the version after 0.5.0 a correcting record stores
the ids of the records it lowers in `corrects` (`correctedRecordIds`: the ordinary
records with booked hours on one of its keys) - written by "Accept the current
values" and by the SAP bookings import. Older corrections have no links; for them
(`correctionLinks`) the ordinary records created **strictly before** the correction
that touch one of its items count as corrected. (Before, "at or after" was used, so
the import's new record - written in the same second as the correction for the old
one - took that correction with it when taken back, and the old booking counted
again.) `dependentCorrections(records, id)` = the corrections linked to a record.

## Taking a booking back (`takeBack.ts`)

- `takeBackRecords(records, ids)` removes the records and every correction whose
  links are all among them (or gone). A correction that also corrects records that
  stay is **reduced**: each item rises by the hours of the records taken back on its
  key, at most to 0; its lines follow, `corrects` keeps the others. The hours taken
  back are **one pool** per record and key that all linked corrections draw from in
  order (oldest first): the same hours never lift two corrections. What the pool
  cannot cover stays on the correction (also when none of its records is left). So
  taking back a positive booking **never raises** what counts as booked (invariant
  test over generated sequences, `takeBackPool.test.ts`), and taking back a record
  that was already corrected away does not change it.
- `periodTakeBackIds(records, record)` - "all bookings of this period": every
  ordinary record whose period lies inside the record's period, and the corrections
  inside it that correct nothing else.
- `bookedInRange(records, range)` - what counts as booked on dates in a range (hours
  above 0 per key) and how many ordinary records still contribute: the take-back
  question names them.
- `repairBookingRecords(records)` (`repair.ts`) - the one-off repair on load, see
  `docs/features/data-storage.md`.

## Default period and cut week segments

- `defaultBookingPeriod(data, today)` - the month of the latest date (up to the end of
  the current month) with project hours not booked yet (`latestUnbookedDate`, day and
  week-level hours), otherwise the current month.
- `cutSegmentsWithWeekHours(data, range)` - week segments with week-level hours that
  the range covers only partly, with `countedHere` (segment start inside the range,
  so the hours are in its table) - used to explain day and custom periods.

## Booking lines (`line.ts`)

`bookingLine(settings, periodLabel, project, category, hc, sub?)` builds one table row; used
by `buildBooking` and by correcting records.

## Clipboard format (`clipboard.ts`)

Tab-separated text, rows joined by `\r\n`, so it pastes into the SAP grid. Every row
has **exactly SAP's seven columns in SAP's order** (`SAP_COLUMNS`): Sendestelle
(sending cost center), SL-ST-Art (activity type), Empfänger-PSP-Element (receiver),
Menge gesamt (hours), ME (unit), Personalnummer (personnel no.), Text - the cells the
old booking workbook copied. The **project name is not a SAP column**: the booking
table shows it, the copy leaves it out (up to 0.5.4 it was copied first and shifted
every pasted row by one). `settings.booking.copyColumns` says which SAP columns are
filled; a column switched off is copied as an **empty cell** (`sapCell`), so the other
columns never move. Hours use the configured decimal separator with trailing zeros
removed (`50,5`, `7`, `8,33`). Tabs and line breaks inside cells are replaced by
spaces. The optional header row has **SAP's own column titles** (`SAP_COLUMN_TITLES`)
in every UI language, because it goes into SAP. `bookingColumnToText` copies a single
column of the table (the name too), one value per line (for entering SAP column by
column).

**Stored column choice:** `normalizeCopyColumns` keeps only SAP columns, in SAP
order, each once; with nothing usable left (no list, or only "name") all seven. It
runs on every load (`storage/normalize.ts`, the browser preview's `withDefaults`), so
"name" disappears from the settings of 0.5.4 and older. The default lists all seven.
