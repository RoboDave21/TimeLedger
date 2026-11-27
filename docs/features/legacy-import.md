# Old Excel workbook import

Before TimeLedger the owner recorded hours in an Excel workbook. The Import screen
(tab **Old Excel workbook**) reads it once and takes over projects, clock times,
project hours, vacation and flextime days, public holidays, the profile and the
flextime start balance. Nothing is written before the owner has seen a preview.

## In plain language

1. "Choose Excel file..." opens a file dialog (`.xlsx`), or the workbook is **dropped
   onto the card** (drag and drop, `.xlsx` / `.xlsm`, see `sap-statement-check.md`
   "Drag and drop"). The workbook is read in the main process; a wrong file, a file
   over 30 MB (`MAX_WORKBOOK_BYTES`, refused before it is opened) or a workbook
   without the sheet "Stunden" gives a clear, translated message. Only rows that hold
   something are visited (a stray cell far down creates no empty rows).
2. The preview shows file and year, then one line per topic:
   - **Period** of the day rows.
   - **Projects:** new / already there, per category; the new ones on request
     (archived and "no code yet" marked).
   - **Days:** new / already with data. For days that already have data the owner
     chooses once for all: **Keep my days** (default) or **Replace with Excel**.
   - **In the workbook:** hours on projects, vacation days, flextime days (figures of
     the whole workbook, to compare with the file).
   - **Public holidays** that will be added ("1 new"; only dates that are not
     holidays yet). Like the other lines it describes what will happen, not what
     happened.
   - **Profile:** only empty fields are filled; if the workbook has other values for
     filled fields, a tick box "Replace my profile data (...)" offers to overwrite them.
   - **Flextime start:** a tick box to set the start balance and start date from the
     workbook; ticked by default only when the app has no start balance yet (0).
   - **What could not be read** in the shared problem list (cell, day, why, what
     happens; `import-problems.md`): unknown marker, hours in a column without a
     project name, an interval ending before it starts, an end without a start, a cell
     that is no clock time, text or negative hours in an hours cell, a date typed as
     text that is none, a flextime start (U3) that is no number, a holiday without a
     name, a time or hours cell whose formula gives an Excel error ("#DIV/0!",
     `formulaError`) or has no saved result (`formulaWithoutResult`: the file was not
     calculated before it was saved), and a date on a second row (`duplicateDate`,
     below).
   - **24:00** as an end time (typed "24:00", or Excel's whole day 1,0) is the end of
     the day (1440), not 00:00 (`endClockOf`).
   - **Same date twice:** the app stores one day per date, so two rows of one date
     become one day before anything is planned (`main/legacy/sameDate.ts`): a row with
     the same content as the first is read once ("Wird nur einmal gezählt."), a row
     with other content is merged into it - clock times side by side, hours per
     project added, the first marker, both comments ("Beide Zeilen werden ein Tag
     (Zeiten und Stunden zusammen)."). The problem names the date cell of the second
     row and the first row. So the preview's totals are exactly what is written.
3. **Import N days** writes everything as one undo step ("Import Excel workbook"),
   shows a toast with Undo and a note "Workbook imported (13 - 17 Jul 2026)" (first to
   last day written) with "Open in Timesheet". Like the GFOS note it shows only while
   the import is in effect: undo or replacing all data hides it, redo brings it back.
   When no day was written (only projects or settings), there is no note.

## Workbook layout

Column and row numbers are 1-based as Excel shows them. All of it lives in
`src/main/legacy/layout.ts`; change it there if the workbook changes.

| Sheet | What | Where |
| ----- | ---- | ----- |
| `Stunden` | Project names / codes | rows 3 / 4, one project per column |
| | Project columns per category | 25-41 cost center, 43-105 development, 107-225 execution, 227-345 offer, 347-348 other |
| | Day rows | from row 7; a row is a day when column 3 holds a date |
| | Marker | column 4: `URL` vacation, `GLZ` flextime day off, `FEI` public holiday (nothing to import); other text -> warning. A marker written by a formula (the workbook does this on public holidays) cannot be read as text and counts as "nothing to import" |
| | Clock intervals | column pairs 4/5, 6/7, 8/9, 10/11 (start/end); a start without an end is an open interval |
| | Project hours | decimal hours in the project columns (`Math.round(value * 100)` Hc; zero is ignored; negative hours and text with digits are skipped with a warning) |
| | Day comment | column 349 |
| | Flextime start balance | cell U3 (decimal hours); its date is the first date row |
| `GFOS` (optional) | Interval notes | from row 5: column 18 date, 20 start time, 25 note; matched by date + start minute, kind from the note like the GFOS paste |
| | First name | cell W5 |
| `Feiertage` (optional) | Holidays | rows 4-36: column 2 date, column 4 name |
| `Config & SAP buchen` | Profile | I3 last name, I4 personnel number, I5 cost center (also the activity type) |

Rules: a column without a name in row 3 is not a project; hours in such a column are
skipped with a warning naming the column letters. A code starting with "noch nicht"
means no code yet (empty). A hidden column is an archived project. Whitespace runs in
names and codes collapse to one space. Days without times, hours, marker or comment
are left out. The year is the year most date rows belong to.

## Planning and applying

- **Projects** are matched with existing ones (trimmed, case-insensitive), in this
  order: same name and code in the same category; same non-empty code in the same
  category (renamed project); same name in the same category (code changed); same
  name and code in any category (moved in the app). The code-only and name-only
  rules apply only when that code or name occurs once in the category, in the app
  and in the workbook: several cost center items share the cost center as code and
  are different projects. Matches are reused, the rest are created (hidden columns
  as archived). The same name and code twice in the workbook is created once. A built-in category that was deleted
  is created again for its projects (the preview says so).
- **Days** that are not in the app yet are written; existing ones are kept or
  replaced as chosen. Hours of two workbook columns that map to the same project are
  added up. A day's taken-over worked value (`workedOverrideHc` in the result; the
  reader does not fill it today) is stored with `workedOverrideSource: 'legacyExcel'`,
  so the day says "Aus der alten Excel-Datei übernommen".
- **Holidays:** the affected years are generated first (as the Timesheet does), then
  only dates that are not holidays yet are added.

## Where the code is

| What | Files |
| ---- | ----- |
| Reader (main process, exceljs) | `src/main/legacy/layout.ts`, `cellValue.ts` (formula / rich text / UTC dates and times, formulas without a value, 24:00, used rows), `readProjects.ts`, `readDays.ts`, `sameDate.ts` (one date on two rows), `readGfosNotes.ts`, `readExtras.ts` (holidays, profile), `readWorkbook.ts`; tests `readWorkbook.test.ts` with an in-memory fictitious workbook (`testWorkbook.ts`), `readEdges.test.ts` (same date twice, formula errors, 24:00, a stray cell; real XLSX bytes) |
| Dialog + IPC | `src/main/ipc/legacyHandlers.ts` |
| Result type, warnings | `src/shared/types/legacyImport.ts` |
| Error codes across IPC | `src/shared/importers/legacyError.ts` |
| Plan, project matching, apply | `src/shared/importers/legacyPlan.ts`, `legacyProjects.ts`, `legacyApply.ts` (+ `legacyPlan.test.ts`) |
| Store action | `src/renderer/data/actions/legacyImportActions.ts` |
| Screen | `src/renderer/features/importer/excel/*`, `logic/excelSummary.ts` |
| Browser preview sample | `src/shared/demo/demoLegacyImport.ts` (used by `browserApi.pickLegacyExcel`) |

Not in scope: comparing Excel's own day totals with TimeLedger's, past SAP bookings.
