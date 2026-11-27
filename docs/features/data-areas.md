# Your data: export, import and delete one area

Settings › Data › **Your data** ("Deine Daten"). Each of three parts of the data can be
saved as its own file, brought back from such a file (also into another TimeLedger)
or deleted, without touching the rest. The full backup ("Export everything" /
"Import from a backup file") stays as it was; the Import screen is not involved.

Code: pure logic `src/shared/dataAreas/`, store actions
`src/renderer/data/actions/dataAreaActions.ts`, screen
`src/renderer/features/settings/sections/data/` (`YourDataGroup`, `AreaRow`,
`AreaImportDialog`, `AreaDeleteDialog`, `useDataAreaCommands`), sentences
`features/settings/logic/areaText.ts`, texts `i18n/*/dataAreas.ts`.

## The three areas

| Area | Holds | Not in it |
| ---- | ----- | --------- |
| **Projects** | `projects.json`: projects (incl. archived), categories, sub-positions | the settings of kinds of projects with sub-positions (Settings › Sub-positions) |
| **Times** | everything of the Timesheet: the days (`days-<year>.json`: clock times with their kinds, whole / part-day absences, taken-over values with their source, notes, day project hours with their cell notes) and the Whole week hours (`weekAllocations.json`) | holidays, flextime / vacation corrections, payouts and start values (all Settings), SAP's monthly balances (`sapBalances.json`, Prüfen) |
| **SAP bookings** | `bookings.json`: every booking record with its items, lines, document numbers and correction links | - |

Each row shows what is in it ("17 projects · 5 categories", "85 days · 2026",
"1 SAP booking") and has **Export...**, **Import...**, **Delete...** (Export and Delete
are greyed while the area is empty).

## The file

One JSON file per area, `TimeLedger-<Area>-<date>.json` (area word in the UI
language: "TimeLedger-Projekte-2026-11-26.json"):

```json
{ "app": "TimeLedger", "area": "projects" | "times" | "bookings",
  "appVersion": "0.5.1", "formatVersion": 2, "exportedAt": "<ISO time>",
  "content": { ... } }
```

- `projects`: `{ categories, projects }` (the `projects.json` shape).
- `times`: `{ days, weekAllocations, projects }`; `bookings`: `{ records, projects }`.
  `projects` holds the projects (with their categories) the hours / bookings refer
  to, so the file can be imported where they are missing.
- The content sits under `content`, not `data` like the full backup, so "Import from
  a backup file" refuses an area file ("not a TimeLedger backup") instead of
  replacing everything with it.
- Written through `saveTextFile` (save dialog in Documents; UTF-8 with byte order
  mark, which the reader skips). Read with the window's own file picker
  (`pickTextFile`), in the desktop app too: the file is only read, so the main
  process is not involved.

## Import

Pick a file -> a **preview**: from which TimeLedger and when, what the file holds,
and what happens here per kind of item ("3 new · 2 changed · 47 unchanged"), plus
sentences for projects carried along ("2 projects the times refer to are missing
here and are added"), sub-positions added, categories added.

- **Default: add.** New items are added, items with the same identity are replaced by
  the file's version, nothing is deleted.
- **"Delete everything in this area first"**: afterwards the area holds exactly the
  file. Times and SAP bookings: all days / Whole week rows / records are replaced.
  Projects: projects not in the file are deleted *with their hours and SAP booking
  items* (the preview names them); projects in the file keep their id here, so their
  hours stay. Categories become the file's. A backup is made before applying.
- One undo step either way (`importProjectsFile` / `importTimesFile` /
  `importBookingsFile`), toast with Undo.

**Identity**

- Project (`projectMatch.ts`), in steps, each project here claimed once: the same
  id; else the same receiver (with / without the leading "M", `matchKey` of the
  project list import) **and** the same name; else the same receiver when it is
  unique (one project here has it and one still unmatched project of the file - a
  renamed project); else the same name (only when one of the two has no receiver). A
  matched project keeps its id here; hours and bookings from the file are moved onto
  it.
- **Which project is which** when several projects here share the receiver
  (meetings and training on one cost center) and the file project's name matches
  none of them: nothing is guessed. The preview lists it ("Diese Projekte in der
  Datei haben einen Empfänger, den sich hier mehrere Projekte teilen …") with a
  choice per project - one of the projects here, or "Als neues Projekt anlegen"
  (`AreaProjectChoices.tsx`, `ImportPreview.ambiguous`, `ProjectChoices`); the
  import button waits until every one is chosen.
- Category: id, else name. Sub-position: id, else ending, else name; sub-positions are
  only ever added, never removed.
- Day: date (the file's day replaces the day here). Whole week: segment start.
- Booking record: id, else period + document number. A matched record keeps its id
  here; correction links (`corrects`) are translated to the ids here.

A times / bookings file never changes projects that exist here, except adding
missing sub-positions.

**Wrong files** give a plain message: not a TimeLedger file, a full backup (use
"Import from a backup file"), another area ("This file holds Times. Import it in the
row Times."), a newer format version, damaged (unreadable JSON of ours, hours on a
project the file does not carry), or a value TimeLedger never writes - the content is
checked with the shared data check (`@shared/dataCheck`, the same as backups and the
data folder: types, real calendar dates, whole non-negative hours, interval kinds and
0-24 h times, absence types, colours only "#hex"); the message names the place
("days › 2026 › 2026-10-05 › absence › hc") and nothing of the file is imported.

## Delete

Clicking **Delete...** opens a question that names exactly what goes and what stays,
says "A backup is made first." and "Ctrl+Z undoes it afterwards". Only after
**Delete** the **backup** of the data folder is made (`backups/<timestamp>/`, the same
as "Create backup now"; in the browser preview there is no folder, the dialog says so)
- a cancelled question writes nothing. If the backup fails (or saving fails, so the
backup would miss changes), nothing is deleted. One undo step; the toast names the
backup and has Undo.

| Delete | Goes | Stays |
| ------ | ---- | ----- |
| Projects | all projects, sub-positions and categories (the built-in categories come back new), the hours on them (days and Whole week), the SAP booking records / items of them | clock times, absences, notes (their hours go back to the rest) |
| Times | every day and every Whole week row (incl. project hours) | projects and SAP bookings - booked weeks then show "Changed" until the times are back |
| SAP bookings | every booking record (weeks show "not booked") | times, projects |
| **Delete everything...** (with the backups) | the three areas, flextime / vacation corrections, SAP's monthly balances | all settings: profile, working time, time rules, flextime / vacation start values and payouts, holidays, booking format, sub-positions, appearance |

"Delete everything" also wants the word **DELETE** / **LÖSCHEN** typed (case does not
matter) before its button works.

A record that keeps items of other projects (only when "replace" removes some
projects) loses just the removed projects' items and lines; a correction's link to a
removed record goes too.
