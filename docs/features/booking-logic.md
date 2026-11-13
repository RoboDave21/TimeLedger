# Booking logic (SAP)

How TimeLedger prepares the SAP time sheet: which period is booked, how hours are
summed per project, what counts as already booked and how the table is copied.
Code: `src/shared/booking/`.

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

## Already booked (`booked.ts`)

Each `BookingRecord` stores per-(date, project) `items`. `bookedIndex` sums the
items of all records. Day status compared with the current allocations:

- `none` - nothing booked for the day
- `booked` - every allocation equals its booked hours, nothing else booked
- `changed` - some project has more booked than allocated now (also when an
  allocation was removed after booking)
- `partial` - anything else (something booked, something still open)

## Aggregation (`aggregate.ts`)

`buildBooking(data, period, { onlyUnbooked }, today)`:

1. Per day and project: allocated hours (duplicate rows summed).
2. With `onlyUnbooked`, already booked hours are subtracted. A negative difference
   produces a `bookedMoreThanAllocated` warning (with date and hours) and contributes
   nothing - SAP corrections are left to the user.
3. Items are summed per project into one `BookingLine` per project with hours > 0,
   sorted by category `sortIndex`, then project name.
4. Warnings: `missingCode` (empty receiver; the line is still included) and
   `unknownProject` (allocation to a deleted project; left out of lines and items).
5. Period totals (`workedHc`, `allocatedHc`, `unassignedHc`, `unassignedDates`,
   `alreadyBookedHc`) do not depend on `onlyUnbooked`. Unassigned hours count only
   days up to today.

Line fields: name = project name, sending cost center and activity type from the
profile, receiver = project code, unit `h`, personnel number from the profile, text
as above. `createBookingRecord` snapshots lines and items with the period label.

## Clipboard format (`clipboard.ts`)

Tab-separated text, rows joined by `\r\n`, so it pastes into the SAP grid. Columns
are `settings.booking.copyColumns`, always in SAP order (name, sending cost center,
activity type, receiver, hours, unit, personnel no., text). Hours use the configured
decimal separator with trailing zeros removed (`50,5`, `7`, `8,33`). Tabs and line
breaks inside cells are replaced by spaces. An optional header row uses the English
column labels.
