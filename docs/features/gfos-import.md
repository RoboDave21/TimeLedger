# GFOS import (paste)

The user copies the booking table from the GFOS time-system website and pastes it
into TimeLedger. The clock intervals are read, compared with the stored days and
applied day by day.

## Logic (`src/shared/importers/`)

### Parsing (`gfosPaste.ts`, `parseGfosPaste`)

One line per clock interval, usually tab-separated (fictitious example):

```
01.09.2026	1	30T	1234	01.09.2026	1	07:38	16:50	Doe	Jane	Dienstag		1
01.09.2026	2	30T	1234	01.09.2026	2	17:15	19:13	Doe	Jane	Dienstag	Homeoffice	2
```

Per line:

- The first `dd.mm.yyyy` token is the date.
- The first `hh:mm` token after it is the start; an `hh:mm` token directly after the
  start is the end, otherwise the interval is open (`end: null`).
- Note: in tab-separated rows the cell 5 positions after the start cell. In other
  rows (space-separated or too few cells) the whole line is searched for keywords
  and the matching word is kept as note.
- Kind from the note: `home office` -> homeoffice; `Passive Reisezeit` / `Passive RZ`
  -> passiveTravel; `Dienstreise` -> businessTrip; `Schulung` / `Seminar` -> training;
  `Arzt` / `doctor` / `Behörde` -> paidAbsence; `Zeitausgleich` / `Gleitzeit` /
  `GLZ` -> flextime; else office (also in the old Excel workbook's GFOS sheet).
  The note text is kept unless it just names the kind ("Homeoffice",
  "Dienstreise", "Passive Reisezeit", "Schulung"). The preview names passive travel
  "Business trip", like the timesheet (the stored kind stays `passiveTravel`).
- Blank lines and lines with neither a date nor a clock time (the "ui-button" line,
  the table heading) are ignored silently. Every other line that cannot be read is
  listed in `skipped` with line number, a reason code that the screen translates,
  the failing cell (`value`) and the day when known: `noDate` (clock times but no
  date), `dateFormat` ("1.9.26", "2026-09-01"), `invalidDate` (31.02.),
  `noClockTime`, `invalidClockTime` (25:00, also a mistyped "7:6O" - start or end:
  a mistyped end is no longer read as "still clocked in"). See `import-problems.md`.
- `intervalNoteFields(note)` turns a note cell into kind + note; the old-workbook
  import uses it for its "GFOS" sheet.

Days are grouped by date and sorted; intervals are sorted and exact duplicates
(same start, end, kind, note) dropped, so pasting overlapping copies is harmless.

### Diff and apply (`gfosDiff.ts`)

- `diffGfosImport(data, parsed)` - per parsed day: `new` (no stored intervals),
  `same` (same start/end/kind set; notes ignored) or `changed`, with before/after.
- `applyGfosDay(entry, parsedDay)` - replaces only the intervals; absence, note,
  override and allocations stay.

## UI

Import screen, tab **Clock times from GFOS** (the default tab). Code:
`src/renderer/features/importer/gfos/`, logic `logic/gfosModel.ts` (+ test), state
`state/importUi.ts`, commands `useImportCommands.ts`.

- **Paste zone:** says what to copy in GFOS; Ctrl+V anywhere on the screen (not in a
  text field) or the button "Paste from clipboard" (`readClipboardText`). "Paste into
  a text field instead" opens a text area for when the clipboard cannot be read (it
  opens by itself when reading fails). The text is parsed at once, no extra button.
  GFOS is pasted, not opened as a file, so this tab takes no dropped file (a file
  dropped here does nothing).
- **Preview:** one summary line (days found: new, changed, unchanged, with an error;
  lines skipped), then a table of the new, changed and broken days: tick box, day,
  status, clock times stored now and from GFOS. New and changed days are ticked by
  default and can be unticked one by one or all at once. A changed day carries the
  amber badge "Changes stored times" (tooltip: hand corrections are replaced too) and
  its stored times are struck through. An interval without an end is shown as
  "open". A day with an interval that ends before it starts is marked "End before
  start" and cannot be written; badge and times use the warning (amber) colour, like
  broken clock times everywhere (red is only for over-assignment). Unchanged days are only counted ("Show 3 unchanged
  days" expands them); lines that could not be read are in the shared problem list
  (line, day, the line as found, why, "Zeile nicht übernommen"; `import-problems.md`).
  Pasting again replaces the paste; the paste survives switching screens.
- **Nothing recognised:** a kind message with a fictitious valid row (the example
  above) and the problem list.
- **Write N days:** builds the entries with `applyGfosDay` (only intervals change)
  and writes them with `applyDayEntries(entries, 'importClockTimes')` as one undo
  step, after generating missing holiday years of those dates (`ensureHolidayYears`,
  so targets are right). Then a toast with Undo, the paste is cleared and a note
  offers "Open in Timesheet" (first written day). The note names exactly what was
  written: up to three days one by one ("Clock times written for 9 Nov, 17 Nov, 19 Nov
  2026."), more as a count ("... for 12 days within 2 - 19 Nov 2026."), never a range
  that suggests days in between.
- **The note shows only while the import is in effect** (`logic/appliedNote.ts`): it
  keeps the days object the import wrote and hides as soon as that is no longer the
  current data or an undo step before it - after undo (Ctrl+Z, the sidebar, the toast)
  and after all data is replaced (e.g. "Load demo data"). Redo brings it back.
