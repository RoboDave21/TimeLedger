# Settings - decision log

Why the Settings screen is built the way it is. Newest entries at the top.

## 2026-11-14 - Refused input says why (one shared note)

Fields that rejected a value restored the old one silently. Now the commit inputs can
say why: `HoursInput`, `NumberInput`, `ClockInput` with `explainRefusal` and
`CommitTextInput` with `refusedReason` show "Not saved. <what is allowed>" in a small
floating note below the field for six seconds or until the next keystroke (announced
to screen readers, no layout shift). The text comes from the input itself (range from
`maxHc` / `min` / `max`), so every field in Settings uses the same wording. It is
opt-in so the timesheet grid (out of scope of this round) keeps its behaviour; it
could be switched on there later. Considered: a toast (far from the field) and the
`Field` error line (many Settings inputs are not inside a `Field`).

## 2026-11-14 - Honest previews instead of sample names

The booking text previews (Settings, categories dialog, the SAP Booking placeholder)
used sample names ("Doe") while the profile was empty, so they hid that the real text
starts with ":". `exampleBookingText` now uses the real profile, and a quiet
`ProfileGapNote` names the missing fields (Settings > Profile, SAP booking format, SAP
Booking with "Open profile"). Which fields count: the names the template uses and the
personnel number / cost center / activity type when their column is copied
(`missingProfileFields`). Booking is never blocked. A personnel number with non-digits
only changes the field's hint. The copied-line preview is built with `bookingLine`, the
same function as the real copy, from the first active project with a receiver and its
category (so the " - project" suffix appears exactly when it will in SAP).

## 2026-11-14 - Vacation tiles in hours like the top-bar chip

The tiles showed "42,5" next to "Urlaubstage bis heute", which read as days. All tiles
now show hours with the unit and two decimals like the Vacation chip ("139,50 h"), and
the sub lines say "vacation hours". With units the five tiles no longer fitted one row
at 1280 px, so the tiles are an even grid (`auto-fit`, min 8.5rem): one row at 1280
and 1920, 3 + 2 at 1024; a long sub line wraps inside its tile.

## 2026-11-14 - Backup file errors travel as codes

A non-backup file showed the raw JSON error ("Unexpected token ..."). Like the Excel
reader (`legacyError.ts`), backup reading now throws `backupErrorMessage(code)`
(`notABackup`, `newerVersion`, `damaged`) in the main process and the browser
preview; Settings > Data turns the code into a translated sentence. A file that is not
JSON counts as "not a TimeLedger backup".

## 2026-11-13 - Text fields save on Enter / leaving, not per keystroke

Every change is an undo step. Saving the profile or the booking template on every
keystroke would fill the undo history with single letters, so text fields use
`CommitTextInput` (ui): the same commit behaviour as `HoursInput` (Enter / Tab / blur
commits, Escape reverts) without selecting all text on focus.

## 2026-11-13 - Time rules are checked as a whole before saving

Each field commits on its own, but some rules depend on two fields (frame start
before frame end, window start before end). A change is applied to a copy of the
rules and checked (`checkTimeRules`); if the copy is invalid nothing is saved and the
message stays next to the group until the next valid change. Single-field ranges
(minutes 0 - 240, hours 0 - 16) are already refused by the inputs themselves.

## 2026-11-13 - "Break applies after" is entered in hours

The setting is stored in minutes but the owner thinks of it as "after 6 hours of
work", so the field is an `HoursInput` (6, 6,5, 6:15) converted to minutes.

## 2026-11-13 - The worked example uses the real rule function

The example ("07:45 - 16:23 without a break -> 8.13 h credited") is computed with
`analyzeIntervals`, on the first weekday that has a break rule, so it can never
disagree with what the timesheet credits. It shows what was deducted and why.

## 2026-11-13 - Negative hours: an option, not a second input

Start balance, carry-over and corrections may be negative. `parseHoursInput` got an
`allowNegative` parameter (also accepts the typographic minus and a leading "+") and
`HoursInput` an `allowNegative` prop; `maxHc` then limits the absolute value.

## 2026-11-13 - Import from a backup says what it replaces

`replaceAllData` clears the undo history, so the import is the one change in Settings
that cannot be undone. The confirmation shows whose data the file holds, how many
projects, days and SAP bookings, and which period, and says it cannot be undone.

## 2026-11-13 - Browser preview: folder actions disabled, export / import work

The preview has no data folder, so Open folder, Move data folder and Create backup now
are disabled with a one-line explanation. Export (download) and import (file picker)
work, so the backup round trip can be tried in the preview. "Load demo data" is shown
only in development and the preview.

## 2026-11-13 - Fixed: project usage did not update for week-level hours

`useProjectUsage` memoised on `days` only, so the Projects screen's hours and "last
used" did not change when only week-level hours changed. It now also depends on
`weekAllocations`.

## 2026-11-14 - Core time in Time rules

Core time windows per weekday (default Mon-Thu 08:30-11:30 and 13:30-16:00, Fri
08:30-12:00) are edited as one compact line per weekday (at most 3 windows, add /
remove buttons) rather than grouped weekdays: seven short lines are easier to read than
a grouping rule, and the owner's days differ only on Friday. Same check-before-save as
the other time rules ("A core time window must end after it starts - not saved.",
overlaps refused). The hint says it is information only.

## 2026-11-14 - Vacation year start in Settings > Vacation

"Vacation year starts on" is two selects (day, month) rather than a date field: a
date input would ask for a year that means nothing here. Switching the month clamps
the day (31 -> 30). The summary title and the carry-over rows name a vacation year
as "2026" when it is the calendar year and as a date range ("1 Sep 2026 – 31 Aug
2027") otherwise, so users with the default see what they saw before. Changing the
start while carry-over values are stored asks first and says to check them
(see `docs/history/time-rules.md`).
