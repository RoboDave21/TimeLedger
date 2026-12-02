# Settings - decision log

Why the Settings screen is built the way it is. Newest entries at the top.

## 2026-11-26 - Your data: export, import and delete one area

The owner wanted to export, import and delete projects, times and SAP bookings each
on their own, in Settings › Data (the Import screen stays as it is). Decisions
(`docs/features/data-areas.md`):

- **What "Times" holds:** what the Timesheet shows and the owner types there - days
  (clock times, absences, taken-over values, notes, day project hours) and Whole week
  hours. Holidays, flextime / vacation corrections, payouts and start values live in
  Settings, SAP's monthly balances in Prüfen, so they stay out (and stay when times
  are deleted). Project hours go with the times: they are cells of the Timesheet.
- **Deleting times keeps the booking records:** they say what SAP has, which deleting
  TimeLedger's times does not change; booked weeks then show "Changed" until the
  times come back (e.g. from the file). They have their own delete.
- **Deleting projects resets the categories to the built-in ones** (the area holds
  categories); the hours on the projects and their booking records / items go too,
  as the owner asked - nothing may point to a missing project.
- **Replace for projects is "the list becomes the file"**, not "delete, then add":
  delete-then-add would wipe the hours of every project even when the same project
  comes straight back. Projects that are not in the file go with their hours.
- **"Delete everything" leaves all settings** (incl. holidays); it removes the three
  areas, corrections and SAP's balances, and wants the word typed.
- **The file uses `content`, not `data`:** the old backup reader takes any
  `{ app: 'TimeLedger', data }` as a full backup; an area file there would have
  replaced everything with defaults plus one area. With `content` it is refused,
  without a change to the main process.
- **No main-process change:** export goes through the existing `saveTextFile`
  (Documents, a JSON filter; it writes a byte order mark, which the reader skips),
  import through the window's own file picker (`<input type="file">`, also in
  Electron) because the file is only read. So this ships as a screen update. A
  dedicated IPC open dialog would show a title and start in Documents, but needs the
  installer.
- **Backups before a delete are ordinary timestamped backups** (like "Create backup
  now"), so the start-up pruning (14 kept) treats them like the others.
- **Identity** like the other imports: receiver with / without "M" (`matchKey`), name
  only when a receiver is missing; booking records by period + document number. A
  matched item keeps its id here and the file's references are translated.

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

## 2026-11-23 - Sub-positions per kind of project

The owner found the single field "Applies to projects whose receiver starts with" with
its hidden "M" rule unintuitive, and EN development projects may need sub-positions
too. Settings > Sub-positions now has one block per **kind of project**: several
receiver beginnings as chips ("AF", "MAF"), its own default sub-positions, its own
"give them these" line, removable with Undo; "Add project kind" below.

- **No hidden M rule:** what is listed is what matches. The old rule (prefix, or "M" +
  prefix) is kept for existing users by converting it into two listed beginnings.
- **Longest beginning wins** when kinds overlap ("AF1" before "AF"); the same
  beginning in two kinds is refused ("Not saved. MAF is already listed for the AF
  projects."), so there is never a tie.
- **No name field:** the heading is the first beginning + "projects" ("AF projects" /
  "AF-Projekte"), "New project kind" while a kind has no beginning. One field less, and
  the heading always says what the block matches.
- **Beginnings are stored upper case** (SAP numbers are upper case; matching ignores
  case anyway).
- **"Add project kind" asks for the first beginning** in one small field instead of
  adding an empty block at once, so no nameless empty blocks are left behind.
- **Load-time conversion, no data-format bump:** settings are deep-merged over the
  defaults, which would keep the stale `prefix` / `defaults` keys next to the default
  `kinds`, so `normalizeAppData` (and the browser preview) replace
  `settings.subPositions` with `normalizeSubPositionSettings(stored value)`: 0.3.0's
  `{ prefix: "AF", defaults }` -> one kind `["AF", "MAF"]` with the same defaults
  (identical matching); a missing prefix counts as "AF" (the old default); an empty
  prefix -> no kind, or a kind without beginnings that keeps the defaults. The next
  save writes the new shape. A format bump would add a backup and a migration step for
  a change that only touches one settings key and loses nothing; an older app that
  reads the new file just falls back to "AF" without defaults.
- **Format-2 conversion** (old data with "AF...ending" receivers) still names
  sub-positions after the defaults: it now takes the defaults of all kinds (each
  ending once), reading either settings shape.

## 2026-11-27 - Sub-positions in plain words; lists instead of "project kinds"

The owner read "Projektart hinzufügen" as his categories (AF / AG / EN) and was not
asked whether projects should get sub-positions. His verdict: a layperson must get it
at once. So the page speaks only of lists: "Unterpositionen für AF / MAF" (all
beginnings), "Weitere Liste hinzufügen (z. B. für EN-Projekte)", an intro that says
what sub-positions are and that categories are something else. "Projektart", "kind"
and "Gruppe" are gone from the UI (internal names stay: `SubPositionKind`).
Decisions:
- Adding an entry asks in place "Auch bei deinen 37 bestehenden AF-Projekten
  anlegen?" - a separate undo step after the entry itself, so "Nur für neue
  Projekte" needs no undo at all. **Archived projects count** (the project list
  import creates ~1000 archived ones that become active once used; they should look
  like the others then); the question says "(davon 30 archiviert)" when there are
  some.
- Projects of the list **without any sub-positions are not part of that question**:
  giving them a single sub-position would switch them from "booked on the project"
  to "booked on sub-positions" by the way. They keep their own line, now worded
  "4 AF-Projekte haben noch keine Unterpositionen · Alle anlegen" (whole list).
- Name repair is offered as a quiet line per entry, never automatically, and only
  for names that are just the number (empty, ending, full receiver).

## 2026-11-27 - Which days are free: statutory holidays, 24 / 31 Dec switches

The owner did not know which days are really free ("shops are often open"). The
page now says it in two sentences and tags every day: "gesetzlich" for the 13
statutory holidays, "frei laut Firma / KV" for 24 / 31 Dec and own days. Decisions:
- **holidays.json stays the effective list.** Every screen (target, Timesheet,
  Insights, SAP check, imports) already reads it, so the rule lives in the changes
  (`calendar/holidayEdits.ts`), not in every reader. The switches and years set on
  their own go to `settings.companyDays` (settings are deep-merged on load, so old
  files get "both on, no exceptions" - exactly the old behaviour; the main process
  only gains the default).
- **Statutory always.** No remove button; `removeHoliday` refuses; a stored year that
  lacks one gets it back on load (silently, like generated years). By law these days
  are free for everybody, and an old list without one was most likely a slip.
- **The stored list decides for a stored year**, the exceptions only remember it.
  Old lists without 24 Dec (removed by hand, or by the SAP import of 2026-11-27)
  therefore stay working days and show "2019: Arbeitstag"; flipping a switch records
  every year that differs from the old switch first, so switching off and on again
  never brings back a day the user or SAP took away.
- An exception keeps its value even when it equals the switch (e.g. "2019 working
  laut SAP" while 24 Dec is switched off): switching on again must not make 2019
  free. Only a year the user sets back to the switch by hand loses its exception.
- **Reset {year}** follows the switches and drops own days, renames and the user's
  own years, but keeps what SAP showed (SAP is binding for the past; undo exists).
- Removing 24 / 31 Dec of one year keeps a struck-through row "2019: Arbeitstag"
  with "Doch frei" instead of the row just vanishing, so a newcomer sees why.

## 2026-11-27 - Vacation in hours only

The top bar's tooltip ("about 22.6 days ... 1 day = 8.50 h") and Settings > Vacation
("= 22.6 days of 8.5 h (Monday)") converted hours to days with the Monday target. The
owner manages vacation purely in hours (192.50 h a year, any amount, even 1 h); the
conversion was misleading (Friday is shorter, so 192.50 h are 25 working days, not
22.6) and is removed with its texts and `daysTenths`.

## 2026-12-02 - "Add the project name" moved to SAP booking format (round Z, Z2)

The per-category switch "Add the project name to the SAP booking text" lived in the
Projects categories dialog, where the owner found it out of place. It is a booking
text rule, so it moved to Settings > SAP booking format as "Project name in the
booking text": one checkbox per category with a short explanation and a live example.
The data stays `Category.appendProjectNameToText` (nothing converted): the SAP
bookings import relies on it to tell projects on one receiver apart, and
`bookingText` appends the name. The example takes the first ticked category's first
active named project, so it shows a real case (e.g. "Meetings") rather than a sample.
