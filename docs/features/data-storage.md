# Data storage: files, folder, backups

How TimeLedger keeps its data on disk. Code: `src/main/storage/` (pure Node, testable
without Electron) plus thin Electron wiring in `src/main/` (`appPaths.ts`,
`window.ts`, `ipc/`). The renderer never touches files; it calls the API in
`src/shared/ipc.ts` (see `docs/features/app-store.md`).

## In plain language

- All data lives in **one folder** as readable JSON files.
- Changes are saved automatically about half a second after you stop typing, and
  once more when the window closes. One change is written as a whole or not at all.
- If saving fails, the window does **not** close silently: it asks (Retry / Save a
  rescue copy... / Close anyway / Keep working).
- Every start makes a **backup** copy of the folder (at most one per 20 hours, the
  newest 14 are kept). A backup is complete or not there.
- You can **move** the folder (e.g. into OneDrive). The old folder is never deleted; a
  folder that is not empty and not a TimeLedger folder is refused.
- A file changed by someone else since TimeLedger read it (TimeLedger on the other PC,
  via OneDrive) is never overwritten silently: TimeLedger stops saving and asks.
- A missing data folder (drive unplugged, OneDrive not synced yet) or a damaged
  pointer to it is reported with the path - the app never starts empty instead.
- A damaged file is put aside (`<name>.corrupt-<timestamp>`) instead of crashing the
  app; the app starts with defaults for that part and reports the file. A file that
  is readable JSON but holds something TimeLedger never writes is opened anyway; a
  notice names the file and the place, and the folder is backed up before the next
  save. Your own data folder is never refused for that.

## Files in the data folder

```
<dataDir>/
  settings.json      Settings          (deep-merged over the defaults on load)
  projects.json      { categories, projects }
  holidays.json      { "2026": [ { date, name, key? } ], ... }   key: built-in holiday id (optional)
  adjustments.json   { flextime: [...], vacation: [...] }
  bookings.json      { records: [...] }
  weekAllocations.json { "2026-11-09": [ { projectId, hc, note? } ], ... }
  sapBalances.json   { "2019-03": { month, flexStartHc, flexEndHc, vacationRemainingHc, printed } }
  days-2026.json     { "2026-11-13": DayEntry, ... }   one file per calendar year
  meta.json          { formatVersion: 2 }
  save-journal.json  only while a change is being written (see "One change, one save")
  days-2026.conflict-2026-11-27_120000.json   our version when the file changed on disk
  backups/2026-11-13_081500/*.json
  backups/.incomplete-<name>/   only while a backup is being copied (never a backup)
  backups/before-format-2_2026-11-23_154648/*.json   (copy made before the format-2 conversion; never pruned)
```

- A missing document is replaced by its default (`src/shared/defaults.ts`).
- `projects.json`: a project has a `name` or a `code` (receiver), not necessarily
  both - `name: ""` is a project with only its number (created by the SAP bookings
  import, named later; `docs/features/projects.md` "Projects without a name"). No
  version bump: older data always has names.
- `projects.json`: a project may carry optional `spellings` - the spellings of its
  receiver over time, `[{ code, from? }]`, oldest first, `from` a month "YYYY-MM"
  (`docs/features/projects.md` "Spellings in SAP"). Only stored with two or more;
  the last is always the project's `code`. No version bump: older projects have none
  and have one spelling. The data check refuses a spelling without a text `code` or
  with a `from` that is not "YYYY-MM"; `readContent` (Settings > Data areas) copies
  it; main stores projects as they come (nothing to strip).
- `bookings.json`: a booking line may carry optional `spellingRange` (`{ from, to }`)
  when its period spans a change of spelling and the target was split into one line
  per spelling (`docs/features/booking-logic.md` "Spelling of then"). Older lines have
  none. No version bump.
- `days-*.json`: a day may carry an optional `manualCredit` (time credited by hand,
  `docs/features/time-rules.md` "Credited by you"): `{ frameStart?, frameEnd?,
  break? }`, each `"all"` or whole minutes 1-1440. No version bump: older days have
  none and load unchanged; the data check refuses other keys or values. An empty
  credit is never written, and a day holding only a credit is not kept (with nothing
  else on the day there is nothing a rule took).
- `bookings.json`: a record may carry an optional `documentNo` (the SAP document
  number(s), "123456789" or "123456789, 123456790"; typed on the SAP Booking screen
  or taken from the file names of the SAP bookings import). Older records have none
  and load unchanged (checked in `src/main/storage/normalize.test.ts`). A correcting
  record may carry `corrects` (the ids of the records it corrects, after 0.5.0; older
  ones have none and are read by the timestamp rule, `docs/features/booking-logic.md`).
  **Repair on load** (`repairBookingRecords`, in `normalize.ts` and the browser
  preview's `withDefaults`): a pair "ordinary record X + an older-style correction
  without `corrects`, created after X, same from / to, items exactly X's negated" is
  dropped - the import's "Korrektur" twins of up to 0.5.0. Together they count 0
  hours, so nothing booked changes; every other correction stays. Pure and
  repeatable, so no format version and no extra backup: the files keep the pair until
  `bookings.json` is saved next (the start-up backup of that day has them); no version
  bump.
- `weekAllocations.json` holds hours assigned to a project for a whole **week
  segment** (the days of an ISO week inside one calendar month), keyed by the
  segment's first date (a Monday or the 1st of a month). They are never spread over
  the days. Added after format version 1 shipped: a folder without the file loads it
  as `{}` (no version bump, see `docs/history/data-storage.md`).
- `sapBalances.json` holds SAP's own monthly balances read from imported time
  statements (`docs/features/sap-old-years-import.md`), keyed by month. Added after
  format version 2 shipped like `weekAllocations.json`: a folder without the file loads
  it as `{}`, damaged entries are dropped on load (`cleanSapBalances`), no version bump.
  It is written only by Import > SAP-Zeitnachweise, in the same undo step as the
  days and settings (undo takes it back too). Like every document it is saved through
  `DOC_NAMES`, copied by the folder backups (`*.json`), part of the single-file backup
  (export / import; an older backup without it loads as `{}`, checked in
  `backupFile.test.ts`), replaced by "replace all data" and the demo reset (the demo
  has none: `{}`), and the browser preview's stored data gets `{}` from the defaults
  when it has none (`browserData.ts` `withDefaults`).
- `settings.json` is **deep-merged** over the defaults: settings added in a later
  version get their default value. Arrays (e.g. `targetHcByWeekday`) are replaced as
  a whole, never merged element by element.
- A year without any day entry has no file; saving an empty year deletes the file.
- Writes are **atomic and durable**: the JSON goes to a temp file in the same folder,
  is flushed to the disk (`fsync`), and is then renamed over the target - a crash or a
  power cut never leaves a half-written or empty file. Writes to the same file are
  queued. A rename blocked briefly by a virus scanner or sync client is retried a few
  times. Exported files (backup file, rescue copy, CSV, area files) are written the
  same way (`writeTextAtomic`).

## One change, one save

The renderer sends everything that changed since the last save as **one change**
(`saveChanges`: the named documents and years that differ). Main writes it as one
batch (`storage/saveBatch.ts`):

1. every new file is written to a temp file and flushed to the disk;
2. a small journal `save-journal.json` lists the temp files and their targets;
3. each temp file is renamed over its file, in this order: **days first, then
   projects and the other documents, settings and bookings last** (`saveOrder`);
   an emptied year removes its file;
4. the journal is deleted.

A failure before step 2 changes nothing on disk. A crash or failure after it is
**finished** at the next load or save (`finishJournal`: the remaining renames are
done), so a change is never left half on disk - no hours pointing at removed
projects, no settings (e.g. a flextime start of an old-years import) ahead of their
days. The order matters only for the short moment of the renames.

`meta.json` (the format marker) is written before the first data file of a folder.

## Folder location

| Situation | Data folder |
| --------- | ----------- |
| Installed app | `%APPDATA%/TimeLedger/data` (`<userData>/data`) |
| `npm run dev` | `<project>/.dev-data` (git-ignored) |
| After "move data folder" | the folder stored in `<userData>/config.json` `{ "dataDir": "..." }` |
| `npm run dev:web` | no folder: demo data in the browser's localStorage (`?reset` re-seeds) |

In development the app uses its own userData folder (`%APPDATA%/TimeLedger-dev`), so
the dev pointer file, window state and single-instance lock never mix with the
installed app.

**A folder that cannot be used** (`resolveDataDir` in `storage/paths.ts`): a pointer
file that cannot be read (`pointerDamaged`; the file is left as it is) or a configured
folder that does not exist (`folderMissing`: drive unplugged, OneDrive not synced yet)
is reported - the app does **not** fall back to the default folder, start empty and
write new files there. No startup backup then. The load error screen shows the
message with the path and offers **Try again** (a missing folder that is back works
then) and **Choose another folder...** (the same check as "Move data folder"; nothing
is copied from the unusable folder). A folder that **disappears while the app runs**
is not created again by a save (`folderGone`, the save fails and says so); only a
fresh installation creates its folder with the first save.

Other files in `<userData>`: `window-state.json` (size, position, maximized), and
for updates `app-settings.json` (automatic check, last check), `update.log` and
`screen/` (unpacked screen packages) - never in the data folder, never in a backup
(`docs/features/updates.md`).

### Sandbox switch (development only)

`TIMELEDGER_SANDBOX=<absolute folder>` runs an unpackaged build with
`<folder>/userData` as userData (own single-instance lock, window state, pointer file)
and `<folder>/data` as data folder (`src/main/appPaths.ts`). Use it to try the real
window while the owner's development instance is open on `.dev-data` - without it a
second instance would share that lock and folder. The packaged app ignores it; a
relative path is ignored too. Example (PowerShell, after `npm run build`):

```
$env:TIMELEDGER_SANDBOX = "$env:TEMP\timeledger-sandbox"; npx electron .
```

## Backups

- `createBackup(dataDir)` copies every `*.json` of the data folder into
  `<dataDir>/backups/<YYYY-MM-DD_HHmmss>/` (local time) and returns the path. It copies
  into `backups/.incomplete-<name>/` first and renames that folder only when every file
  is in; a failed copy removes it. So an incomplete backup never counts as the newest
  one (and never suppresses the next startup backup).
- At startup `autoBackup` makes one if the folder holds data (any TimeLedger document:
  every named document, a `days-*.json` or `meta.json` - `hasAppData`) and the newest
  backup is older than 20 hours, then deletes the oldest backup folders so 14 remain.
  Folders with other names are left alone.
- A folder backup copies what is on disk, so it is only made after a successful save:
  "Create backup now", the backup before deleting an area and before "Replace all
  data" **refuse while saving fails** (the copy would miss the latest changes).
- **Export everything** writes one JSON file `{ app: 'TimeLedger', formatVersion,
  exportedAt, data }` from the **data in memory** (saved or not; the renderer sends
  it), so it also rescues changes when saving fails - the close dialog's "Save a
  rescue copy..." is the same file. **Import backup** checks the file (shape, version,
  the shared data check), fills missing parts with defaults and returns the data
  *without applying it*; the UI asks first, makes a folder backup, then calls
  `replaceAllData`.
- **Area files** (Settings > Data > Your data) hold one part only - projects, times or
  SAP bookings - as `{ app: 'TimeLedger', area, appVersion, formatVersion, exportedAt,
  content }`; `content` instead of `data`, so the backup import refuses them. They are
  written and read in the renderer (`@shared/dataAreas`), not by the main process.
  Deleting an area makes a backup with `createBackup` - after the user confirmed, right
  before deleting. See `docs/features/data-areas.md`.

## Checking incoming data

One check (`@shared/dataCheck`, pure, also used by the browser preview) for the data
folder on load, full backup files and area files: types, real calendar dates (no 31
February; a day stored under its own date and year), whole non-negative hours
(hundredths) for worked / assigned / absent hours (corrections and booked
corrections may be negative), interval kinds and clock times 0-1440, absence types,
colours only `#rgb` / `#rrggbb` (with alpha), settings with the type of their
default (numbers whole; `frameStart` / `frameEnd` may be null). A field TimeLedger
always writes but an older file may lack is optional; a field that is there must be
right. The result names the place of the first problem ("days-2026.json › 2026-11-16 ›
intervals › 2 › kind"). An interval whose end is before its start is kept (the rules
show it as an issue). `sapBalances.json` keeps its own cleaning (damaged entries
dropped).

- **Incoming files are strict:** a backup file, an area file or the target of "Move
  data folder" with invalid data is **refused as a whole**, nothing of it is taken.
- **The own data folder is never refused for it.** On load (start, "Try again",
  reload after a conflict, a folder copied by "Move data folder") a file that fails
  the check is loaded as before the check existed (`normalizeAppData`) and reported
  (`loadAll`'s `onProblem`, `SystemInfo.dataProblems`). The app shows a non-blocking
  notice at the top ("Some data files hold values TimeLedger never writes" / "Einige
  Datendateien enthalten Werte, die TimeLedger nie schreibt", with file and place),
  and main makes a folder backup before the first save after such a load (once; a
  failed backup is logged and does not stop saving). Only what cannot be loaded at
  all stops the load: unreadable JSON is moved aside as before (`*.corrupt-*`), and a
  newer format version is refused.

## Moving the data folder

`moveDataDir(current, target, userData, today)`. Nothing about the current folder
changes - neither the pointer file nor the folder main writes to (`ctx.dataDir`) -
until the new folder is checked and loaded:

1. **Check without changing anything** (`storage/folderCheck.ts`):
   - empty (Windows' own `desktop.ini` / `Thumbs.db` do not count) -> copy ours;
   - a complete TimeLedger folder - `meta.json` of a format this version reads and
     every TimeLedger document readable and valid -> **adopt it as it is**, nothing is
     overwritten (a synced folder another PC already filled);
   - refused, nothing happens: newer format (`targetNewer`), a document that cannot be
     read or fails the data check (`targetInvalid`, file and place), TimeLedger files
     without `meta.json` (`targetPartial`), other files and no TimeLedger data
     (`targetForeign`).
2. Empty -> the current TimeLedger documents are copied there (backups stay behind).
3. The folder is **loaded**; only then `<userData>/config.json` is updated and main
   switches. If loading fails, the copied files are removed again and the app stays on
   the old folder. The old folder is never deleted.

The renderer saves first and refuses while saving fails; main returns the new folder's
data with the result and the renderer takes it over (`applyFolderSwitch`), so no save
can go to a folder that was refused.

## Format version and migrations

`meta.json` holds the format version (`DATA_FORMAT_VERSION`, currently 2). It is
written with the first save. On load:

- newer version than the app understands -> clear error ("Please update TimeLedger"),
  nothing is read or written;
- older version -> the steps in `src/main/storage/migrate.ts` run.

### Format 1 -> 2: sub-positions (2026-11-23)

Before sub-positions existed (`docs/features/projects.md` "Sub-positions"), a project
booked on a sub-position held the full receiver as its code ("AF100001.3.00.07"). The
step (`migrateSubPositions.ts`, rules in `convertSubPositionCodes` in
`@shared/projects`):

1. finds projects whose receiver is "AF<digits>" + an ending ("MAF..." too) - when
   there are none, nothing is written and no backup is made;
2. copies the whole folder to `backups/before-format-2_<timestamp>/` (a name the
   automatic pruning never deletes);
3. groups them by their number (with or without the M). The group's project is a
   project holding just the number, if there is one, else the first converted project
   in the list - it keeps its id, name, colour, category; its code becomes the
   number. The others are merged into it and removed (pinned / active if any was;
   their notes appended; the earliest creation date). Each ending becomes a
   sub-position (projects with the same full receiver share one), named like the
   default sub-position with that ending, else like the old project;
4. moves every day hour, week hour, booked item and booking line of those projects to
   project + sub-position (rows that now meet on the same day are merged: hours
   summed, notes joined) and writes only the changed files, `projects.json` last. A run
   that stops half-way repeats at the next start with the same result (sub-position
   ids are derived from the old project ids).

The same conversion runs on an imported backup file of format 1 (`backupFile.ts`)
and on the browser preview's stored data of format 1 (`browserApi.ts`).

To change a stored type: bump `DATA_FORMAT_VERSION`, add a migration step, note it in
`docs/history/data-storage.md`.

## Save on close

When the window is about to close, main sends `timeledger:event:before-close` and
waits for the answer (`closeHandshake.ts`); the preload runs the renderer's
`onBeforeClose` handler (`renderer/data/closeGuard.ts`):

1. the focused input loses focus first, so a draft being typed (day note, grid cell)
   is committed;
2. everything is saved; saved -> answer `close`, the window closes;
3. still saving after 3 s -> "Still saving..." (with **Close anyway**); the save is
   **never cut off** by a timeout - the window closes when it is done;
4. saving failed (or files changed on disk) -> the window stays open and asks
   (`app/CloseGuardDialog.tsx`): **Retry** (after a conflict: **Save my version**),
   **Save a rescue copy...** (the data in memory into a file you pick, the same format
   as "Export everything"), **Close anyway**, **Keep working** (answer `stay`).

Main closes without an answer only when the renderer is gone or hangs
(`render-process-gone`, `unresponsive`) - nothing could be saved from it anyway. With
no handler (still loading, load error screen) the preload answers `close` at once. A
second launch of the app only focuses the running window (single-instance lock).

## Changed on disk (OneDrive, two PCs)

The owner may keep the data folder in OneDrive and use it on two PCs (one at a time).
A lagging sync can bring the other PC's version of a file after TimeLedger read its
own. So main remembers for every data file it read or wrote its modification time,
size and a hash of its text (`storage/diskStamps.ts`, in memory). Before a save
replaces a file it checks: if the file on disk is not what TimeLedger last saw (or a
file appeared that it never read, e.g. a new year synced in), the save **writes
nothing**, keeps our version next to it (`<name>.conflict-<time>.json`, never read as
data) and fails with `conflict`. A file only touched (same text, new time) is no
conflict.

The renderer then stops saving (`saveState: 'conflict'`, "Changed elsewhere" in the
sidebar) and asks (`app/ConflictDialog.tsx`): **Reload from disk** (the changes here
since then are dropped; the conflict copy keeps them), **Keep my version** (saves with
`overwrite`, the other version is then gone - today's startup backup still has it) or
**Decide later** (Retry in the sidebar asks again). Why this and not merging: a merge
of two day files can silently pick wrong hours; stopping and keeping both is simple
and loses nothing. Not covered: two PCs open at the same time on the same folder
(the owner never does that) - the check narrows the window but is no lock.

## IPC boundary

`src/main/ipc/register.ts` registers one handler per `API_METHODS` entry; it does not
compile when a method of `TimeLedgerApi` has no handler. Arguments are validated:
document names must be known (`DOC_NAMES`), years must match `^\d{4}$`, documents and
day maps must be objects, strings must be strings (`saveChanges`: `expectSaveChanges`).
Errors of the data folder cross as codes (`@shared/saving` `storageError`; the
renderer translates them in `errorMessage`, texts `saving.errors.*`).
`saveTextFile` writes UTF-8 with BOM so Excel opens CSV files with the right umlauts. `pickLegacyExcel` opens a
file dialog, reads the old workbook with exceljs (`src/main/legacy/`) and returns a
`LegacyImportResult` without applying it; its errors carry a code (see
`docs/features/legacy-import.md`).
