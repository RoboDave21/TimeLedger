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
- Kind from the note: `home office` -> homeoffice; `Arzt` / `doctor` / `Behörde` ->
  paidAbsence; `Zeitausgleich` / `Gleitzeit` / `GLZ` -> flextime; else office.
  The note text is kept unless it is just "Homeoffice".
- Blank lines are ignored silently. Lines without date or time, invalid dates
  (31.02.) and invalid times (25:00) are listed in `skipped` with line number and
  reason.

Days are grouped by date and sorted; intervals are sorted and exact duplicates
(same start, end, kind, note) dropped, so pasting overlapping copies is harmless.

### Diff and apply (`gfosDiff.ts`)

- `diffGfosImport(data, parsed)` - per parsed day: `new` (no stored intervals),
  `same` (same start/end/kind set; notes ignored) or `changed`, with before/after.
- `applyGfosDay(entry, parsedDay)` - replaces only the intervals; absence, note,
  override and allocations stay.

## UI

_(added when the import screen is built)_
