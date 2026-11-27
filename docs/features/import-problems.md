# Problems of imports, and removing a file before taking over

Nothing an import reads may fall away silently. Whatever a reader cannot read, or a
plan does not take over, becomes one **problem entry** in the preview: which file,
where in it (line, cell, day), the line as found, why in plain words and what the app
did. The owner repairs the file and reads it again. Imports with several files list
their files, and each can be **removed** from the preview before anything is taken
over.

## The shared shape (`src/shared/importers/problems/`)

```ts
interface ImportProblem {
  file: string          // '' = pasted text
  line?: number         // text files, from 1
  column?: string       // Excel cell ("F12")
  date?: IsoDate        // the day it concerns
  dateTo?: IsoDate      // several days (provisional days of a period)
  text?: string         // the line / cell as found, cut to 140 characters (`shortText`)
  reason: ImportProblemReason            // why (translated)
  params?: Record<string, string | number> // the failing value, a label - never translated
  consequence: ImportProblemConsequence  // what the app did (translated)
}
```

Adapters turn what each reader already reports into this shape (`fromParsers.ts`:
`gfosProblems`, `statementProblems`, `sapBookingsProblems`, `legacyProblems`;
`fromSapImport.ts`: `sapImportProblems` - a day's problem belongs to the file of the
print kept, by its file index, also when the month is in two prints;
`fromSapBookings.ts`: `sapBookingsImportProblems`, the lines plus empty files and
documents twice); `problemsByFile` groups them per file (in
the screen's file order, then by line). Tests: `problems/problems.test.ts` (a
fictitious line for every problem kind).

## What each import reports

| Import | Reasons (dictionary `importProblems.reasons`) | What happens |
| ------ | ---------------------------------------------- | ------------ |
| GFOS paste | `invalidClockTime` ("7:6O", "25:00", also a broken end "16:5O"), `invalidDate` (31.02.), `dateFormat` ("1.9.26", "2026-09-01"), `noDate` (times but no date), `noClockTime` (date but no time) | line not taken over |
| SAP time statement (check, import of old years) | `unrecognisedLine`, `invalidClockTime`, `endBeforeStart`, `unreadableListLine` (Zeitumbuchungen / Zeitlohnarten), `dayOutsidePeriod`, `duplicateDay`, `noDayValues`, `weekSumMismatch`, `noColumnHeader`, `unreadablePeriod`, `unreadableFigure` ("GLZ-Saldo Vorperiode" without a readable value), `noPeriod`, `noDayTable` (a print cut off before its day table) | per reason (line / clock time / day skipped, check the week, value missing in the comparison, ...) |
| Import of old years, besides the parser | `noStatement` (unreadable file or none), `tooManyFiles` (beyond 400 at once, picked or in the folder), `provisionalDays` (one entry per period), `unknownLabel`, `noLabel`, `periodInOtherFile` (the same month in two files: the other print is used; when that one is a late reprint without remaining vacation, "only its remaining vacation is used", `onlyVacationUsed`); a warned day says "day skipped" | file left out / days skipped / print not used / only its remaining vacation used |
| SAP bookings | `noUnit`, `unknownUnit` ("MIN"), `invalidHours` ("6,2x"), `ambiguousHours` ("7.500"), `invalidReceiver`, `subtotalLine` ("*" in front); `noBookingLines` (a file without a readable booking line); `documentCopy` (same document number and lines as another file), `documentConflict` (same number, other lines) | line not taken over / nothing taken over or removed for the period (or: file left out) / counted once / nothing can be taken over until one file is removed |
| Old Excel workbook | `unknownMarker`, `hoursWithoutProject`, `endBeforeStart`, `endWithoutStart`, `unreadableTime`, `unreadableHours` (text in an hours cell), `negativeHours`, `unreadableDate` (a date typed as text), `unreadableFlextimeStart` (U3), `holidayWithoutName`, `formulaError` ("#DIV/0!"), `formulaWithoutResult`, `duplicateDate` (a second row of a date) | cell / day row / hours / start value / holiday not taken over; both rows become one day / counted once |

The project list keeps its own table "Lines you should look at" (file, line, text,
what happens and why, incl. numbers seen twice) - it already said all of this.

**Left silent on purpose** (noise, not data): blank lines; in GFOS a line with neither
a date nor a clock time (the "ui-button" line, the table heading, footers); in SAP
bookings a line without any digit (a heading); in the statement the page header (only
"Auswertungszeitraum" and the print date are read - name and numbers never), decoration
lines, the "Mehrarbeit" subheader (only that line), the totals the check does not use, the "end" block, the
lines of a day after a warned day start (that day already has its entry); in the
workbook rows whose date column holds no date-like text, empty or zero hours, GFOS-sheet
notes that match no interval. Exact duplicate GFOS intervals (overlapping copies) are
merged as before.

## The screen (`renderer/features/importer/parts/`)

- **`ImportProblems`**: heading "Probleme beim Einlesen (n)" with **Liste kopieren**
  (plain text per file, `logic/problemText.ts`), one quiet sentence, then per file a
  collapsible group ("datei.txt · 3 Probleme"; all open up to 30 problems, else
  closed; 50 lines per file, then "n weitere zeigen"). Each entry: where ("Zeile 12 ·
  2. Sep 2026", "Zelle F12", "Ganze Datei"), the reason and, muted, what happened, and
  the line as found in mono below (cut with "…", the whole line as tooltip). Used by
  GFOS, Prüfen › SAP-Zeitnachweis (`context="check"`: "the comparison shows everything
  else"), Import › SAP-Zeitnachweise, SAP-Buchungen and the old Excel workbook.
  Warnings never block taking over the rest.
- **`ImportFiles`**: "Dateien (n)" (open up to 8 files), one row per file: name, what
  it holds (month(s) of a statement, the period of a bookings file), its problem count,
  and an X button "Datei aus diesem Import entfernen". Removing re-plans the preview
  without the file and keeps everything else (other files' periods, replace / keep,
  choices for unknown receivers, categories, open years). No confirm - nothing is
  applied yet; choose the file again ("Dateien hinzufügen…") to bring it back. The
  last file removed: the entry card again.
  - Import › SAP-Zeitnachweise: always (also files that are no statements) - its
    overview rows are years, not files.
  - Import › Projektliste: with two or more files - its overview rows are projects
    of all lists together, not files.
  - Import › SAP-Buchungen has **no** file list (since 2026-11-26): its overview rows
    are periods, mostly one file each, so every row of the compact list and every
    period block ends with a quiet **trash button** "Datei aus diesem Import
    entfernen" (`sapBookings/SapBookingsRemove.tsx`). A period with several files
    that add up removes all of them; the tooltip names them ("Die 2 Dateien aus
    diesem Import entfernen: a.txt, b.txt"). With only one file there is no trash
    button ("Abbrechen" does the same).
- **"Dateien hinzufügen…"** (next to "Andere Dateien auswählen" in these three
  previews) reads more files into the current preview; a file from the same place is
  read again in its place. GFOS and the workbook take one paste / file; Prüfen takes
  one statement.

### Same file name

Files with the same name from different folders (two "Zeitnachweis.txt" in "2024-01"
and "2024-02") are different files (`importers/fileNames.ts`, `mergeReadFiles`): in
the desktop app every read file carries its path (`PickedTextFile.path`,
`SapStatementFile.path`), so a file from the **same place** is read again in its
place while one of the same name from **another folder** is kept next to it; every
file sharing a name is then shown with its folder ("2024-01/Zeitnachweis.txt") in the
preview and the problem list. Used by Import › SAP-Zeitnachweise, SAP-Buchungen and
Projektliste. In the browser preview (no paths) the name decides, as before.
