# Data storage: files, folder, backups

How TimeLedger keeps its data on disk. Code: `src/main/storage/` (pure Node, testable
without Electron) plus thin Electron wiring in `src/main/` (`appPaths.ts`,
`window.ts`, `ipc/`). The renderer never touches files; it calls the API in
`src/shared/ipc.ts` (see `docs/features/app-store.md`).

## In plain language

- All data lives in **one folder** as readable JSON files.
- Changes are saved automatically about half a second after you stop typing, and
  once more when the window closes.
- Every start makes a **backup** copy of the folder (at most one per 20 hours, the
  newest 14 are kept).
- You can **move** the folder (e.g. into OneDrive). The old folder is never deleted.
- A damaged file is put aside (`<name>.corrupt-<timestamp>`) instead of crashing the
  app; the app starts with defaults for that part and reports the file.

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
  backups/2026-11-13_081500/*.json
  backups/before-format-2_2026-11-23_154648/*.json   (copy made before the format-2 conversion; never pruned)
```

- A missing document is replaced by its default (`src/shared/defaults.ts`).
- `projects.json`: a project has a `name` or a `code` (receiver), not necessarily
  both - `name: ""` is a project with only its number (created by the SAP bookings
  import, named later; `docs/features/projects.md` "Projects without a name"). No
  version bump: older data always has names.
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
- Writes are **atomic**: the JSON goes to a temp file in the same folder, which is
  then renamed over the target. Writes to the same file are queued. A rename blocked
  briefly by a virus scanner or sync client is retried a few times.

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
  `<dataDir>/backups/<YYYY-MM-DD_HHmmss>/` (local time) and returns the path.
- At startup `autoBackup` makes one if the folder holds data (`settings.json` or a
  `days-*.json`) and the newest backup is older than 20 hours, then deletes the
  oldest backup folders so 14 remain. Folders with other names are left alone.
- **Export backup** writes one JSON file `{ app: 'TimeLedger', formatVersion,
  exportedAt, data }`. **Import backup** validates that shape, fills missing parts
  with defaults and returns the data *without applying it*; the UI asks first and
  then calls `replaceAllData`.
- **Area files** (Settings > Data > Your data) hold one part only - projects, times or
  SAP bookings - as `{ app: 'TimeLedger', area, appVersion, formatVersion, exportedAt,
  content }`; `content` instead of `data`, so the backup import refuses them. They are
  written and read in the renderer (`@shared/dataAreas`), not by the main process.
  Deleting an area makes a backup with `createBackup` first. See
  `docs/features/data-areas.md`.

## Moving the data folder

`moveDataDir(current, target, userData)`:

1. If the target already contains TimeLedger data (`settings.json` or `days-*.json`),
   it is **adopted as-is** - nothing is overwritten (useful for a synced folder that
   another PC already filled).
2. Otherwise the current `*.json` files are copied there (backups stay behind).
3. `<userData>/config.json` is updated. The old folder is never deleted.

The renderer flushes pending saves before and reloads from disk afterwards
(`moveDataFolder()` in `systemActions.ts`).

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

When the window is about to close, main sends `timeledger:event:before-close`; the
preload runs the renderer's `onBeforeClose` handlers (the store flushes its saves) and
answers. Main waits for that answer at most 3 seconds, then closes. A second launch of
the app only focuses the running window (single-instance lock).

## IPC boundary

`src/main/ipc/register.ts` registers one handler per `API_METHODS` entry; it does not
compile when a method of `TimeLedgerApi` has no handler. Arguments are validated:
document names must be known (`DOC_NAMES`), years must match `^\d{4}$`, documents and
day maps must be objects, strings must be strings. `saveTextFile` writes UTF-8 with
BOM so Excel opens CSV files with the right umlauts. `pickLegacyExcel` opens a
file dialog, reads the old workbook with exceljs (`src/main/legacy/`) and returns a
`LegacyImportResult` without applying it; its errors carry a code (see
`docs/features/legacy-import.md`).
