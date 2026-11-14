# Import - decision history

## 2026-11-14 - Import screen: GFOS paste and old Excel workbook

- **Two tabs, GFOS first.** GFOS is pasted every week, the workbook once; tabs keep
  each flow full width and calm. Backup restore stays in Settings > Data (one quiet
  link here).
- **Ctrl+V on the whole screen** pastes (not inside a text field). The text field is
  a fallback when the clipboard cannot be read, and opens by itself then.
- **Days with an interval ending before it starts are shown but cannot be written**
  ("End before start"): `applyDayEntries` refuses such intervals, and writing the
  other days must not fail because of one. Considered: dropping the bad interval
  silently - rejected, it would hide a wrong day.
- **Changed days are ticked by default**, like new ones (the task asked for it): the
  amber badge, struck-through stored times and a tooltip make the overwrite obvious.
- **Selected rows are not highlighted** (only the tick box): with everything ticked by
  default, the accent background made the whole table accent-coloured.
- **After writing**, a success note with "Open in Timesheet" stays above the paste
  zone (the toast has room for only one action, which is Undo).
- **Holiday years** of imported dates are generated before writing
  (`ensureHolidayYears`, not an undo step), so target hours of new years are right
  and the workbook's holidays are added to the built-in ones instead of replacing
  them.

## 2026-11-14 - Old workbook: planning rules

- **Warnings and read errors are codes**, not English text: warnings are structured
  (`LegacyImportWarning`), read errors travel as `TimeLedgerLegacyError:<code>` in
  the IPC error message (`@shared/importers` legacyError). Same for GFOS skip reasons.
- **A deleted built-in category is created again** for workbook projects of that
  category (and the preview says so). Considered: putting them into "Other" or the
  first category - rejected, development projects in "Cost center" would be wrong and
  hard to notice.
- **"In the workbook" figures are of the whole file**, not only of the days that will
  be written, so the owner can compare them with the workbook's own sums.
- **Flextime start is offered ticked only when the start balance is 0** ("not set
  yet"); otherwise the current value is shown next to it.
- **New project ids are assigned on apply**: the preview plans with throwaway ids and
  the action plans again on the current data, so preview and result agree.
- **Project matching is exact first, and code-only / name-only only when
  unambiguous.** The first version matched by code within the category before
  looking at the name. Found with the real workbook: cost center items all carry the
  cost center as code, so they were merged into one project (49 instead of 52
  projects) and hours would have landed on the wrong item.
- **A project moved to another category in the app is found again** (same name and
  code anywhere). Without it, importing again created the moved project a second time.
- **Formula markers on public holidays** arrive from exceljs as an invalid `Date`
  (text result in a time-formatted cell). They are treated as a marker without
  anything to import, not as an unreadable time: the real workbook gave twelve
  false warnings otherwise.
- **Times from exceljs** are read with `getUTC...` and rounded to the minute; numbers
  0..1 are day fractions, numbers from 18264 (1950) on in a date column are serial
  dates. Nothing of type `Date` leaves `src/main/legacy/cellValue.ts`.
