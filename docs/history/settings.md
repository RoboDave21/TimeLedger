# Settings - decision log

Why the Settings screen is built the way it is. Newest entries at the top.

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
