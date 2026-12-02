# History: data storage and app store

## 2026-11-13 - Data layer (storage, IPC, store, undo)

**Storage is plain Node, Electron only at the edge.** `src/main/storage/` takes folder
paths as parameters and uses only `node:fs` / `node:path`, so it is unit-tested with
temp folders. Only `appPaths.ts`, `window*.ts`, `closeHandshake.ts` and `ipc/` import
`electron`.

**Separate userData in development (`TimeLedger-dev`).** Dev and the installed app
would otherwise share `%APPDATA%/TimeLedger`, including the `config.json` pointer -
after moving the real data folder, `npm run dev` would have opened the real data.
The separate folder also keeps the single-instance lock apart, so dev can run next to
the installed app.

**Corrupt files are reported, not just logged.** A file that fails to parse is renamed
to `<name>.corrupt-<timestamp>` and the app starts with defaults for it. Because a
silently missing year would look like lost data, `SystemInfo.corruptFiles` (an
optional, additive field) lists such files so the UI can warn.

**meta.json is written with the first save, not on load.** Loading an empty folder
leaves it empty, so "move data folder" can still treat it as empty and copy data in.

**Backups by folder name, not file times.** Backup folders are named with a local
timestamp; age and pruning use the name. That is deterministic in tests and survives
copying the folder (which can reset modification times). Unknown folders inside
`backups/` are never deleted.

**Rename retry on Windows.** Atomic writes rename a temp file over the target. Sync
clients and virus scanners can hold the target briefly (`EPERM`/`EBUSY`), so the
rename is retried up to 5 times with a short pause.

**Single-file backup format lives in main.** `backupFile.ts` (format + validation) is
pure TS but sits in `src/main/storage/` because the work package could not add files
to `src/shared/`. The browser preview does a smaller duplicate check. Moving it to
`src/shared/` would remove that duplication.

**`onBeforeClose` is an event in the API contract.** `TimeLedgerApi` gained
`onBeforeClose`; `API_METHODS` now lists only request/response methods
(`ApiInvokeMethod`). The preload always answers the close request after running all
handlers (zero handlers -> immediate answer), so main only waits the full 3 s when the
renderer hangs or crashed.

**One `commit` entry point; undo stores references.** Snapshots of `data` are free
thanks to structural sharing, so undo needs no diffing or command objects. The same
identity comparison tells persistence which files to write.

**Holiday generation is not an undo step.** `ensureHolidayYears` uses
`commitSilently`, which also patches every history snapshot. Otherwise undoing an
earlier edit would remove a generated year that a screen still relies on.

**Actions throw on invalid input, return false on no-ops.** Invalid input is a bug in
the calling screen and should be loud; "nothing to change" is normal (e.g. typing the
same value again) and must not create undo steps or saves. No-op detection compares
values structurally and ignores key order.

**One row per project per day.** `setAllocation` merges duplicate rows of a project
(possible after imports) into one, keeping the first row's position and note. This
keeps "hours of project X on day Y" unambiguous for editing.

## 2026-11-13 - weekAllocations.json, no format version bump

Week-level project hours (change round 2) live in a new document
`weekAllocations.json`: `{ "<segment start>": Allocation[] }`. It is purely
additive, so `DATA_FORMAT_VERSION` stays 1: a folder written before has no such file
and loads it as `{}` (the normal "missing document = default" rule; `normalize.ts`
also turns a non-object into `{}`). Backups (folder copy and single-file export) and
the browser preview pick it up automatically through `DOC_NAMES`; the preview spreads
stored data over the defaults so older localStorage data gets `{}` too. The key is
the segment start date (a Monday or the 1st of a month); actions reject other dates.

## 2026-11-23 - Format 2: sub-positions, converted automatically with a backup

AF projects are booked on sub-positions of their PSP element ("AF100001.3.00.07").
New model: `Project.subPositions: { id, name, ending }[]`, and `subPositionId` next to
`projectId` on allocations (day and week), booked items and booking lines. The full
receiver is derived (code + ending), never stored, so renaming the project number or
an ending cannot leave stale copies. A project + sub-position pair is a "target";
code that needs one key per row uses `targetKey` ("prj-x/sub-y"), so the timesheet
rows, booked index and booking lines needed no second id everywhere.

The owner had projects that held the full receiver as code (4 in his data) and chose
"convert automatically". The fields are additive, but the conversion must run once
and an older app must not read the new data (it would book the project number
without the ending), so `DATA_FORMAT_VERSION` went to 2 with a migration step
(`migrateSubPositions.ts`; rules in `docs/features/data-storage.md`). Decisions:
- A copy of the folder goes to `backups/before-format-2_<timestamp>` first - a name
  `listBackups` / pruning ignore, so it is never deleted automatically. No backup
  when there is nothing to convert.
- Grouping ignores a leading "M" (MAF = AF, as MAG = AG). The project that stays is
  one holding just the number if it exists, else the first converted project in
  projects.json order (the order he created them) - its id, name, colour and
  category stay; the others are merged in (notes appended, pinned / active if any).
- Sub-position ids are derived from the old project ids (`sub-<id>`), so a migration
  interrupted half-way gives the same result when it runs again; projects.json is
  written last for that reason.
- The same pure conversion (`convertSubPositionCodes`) runs on imported backup files
  of format 1 and on the browser preview's stored data, instead of throwing old
  preview data away.

## 2026-11-25 - sapBalances.json (SAP's monthly balances)

A new document for SAP's printed monthly balances from the import of old statements
(`docs/features/sap-old-years-import.md`), so Prüfen can always compare TimeLedger with
SAP. Added like `weekAllocations.json`: a folder without the file loads it as `{}`, no
format bump, no migration. It is its own document (not part of settings or adjustments)
because it is read data, never edited, and grows by one entry per month. Loading drops
damaged entries (`cleanSapBalances`) instead of rejecting the file; backups and the
backup export include it automatically (every `*.json`, every `DOC_NAMES` document).

## 2026-11-27 - Saving safely (W1, after the two AI reviews of 0.5.2)

Both reviews found that the numbers are right but saving had gaps where data could be
lost. Changed (details `docs/features/data-storage.md`):

- **Close never loses data silently.** `flushNow()` says true / false. The close
  handshake waits for the renderer's answer without a time limit (the 3 s timeout
  could close over a slow OneDrive save); the renderer blurs the focused input first,
  saves, and when that failed keeps the window open with Retry / Save a rescue copy...
  / Close anyway / Keep working. Main closes without an answer only for a renderer
  that is gone or hangs. The dialog lives in the renderer because it has the
  translations; a native dialog in main would have needed its own texts.
- **No copy of stale disk data.** "Export everything" (and the rescue copy) now writes
  the renderer's data in memory - the one export that works while saving fails.
  Folder backups (Create backup now, before deleting an area, before "Replace all
  data") and moving the folder copy the disk, so they save first and refuse while
  saving fails, with a message saying why. "Replace all data" makes a backup first
  (it had none). The backup before deleting an area is made only after "Delete" (a
  cancelled question wrote a full plaintext backup before).
- **Moving the folder:** the target is checked without changing it (format version,
  every TimeLedger document valid), then copied / adopted and loaded, and only then
  the pointer and `ctx.dataDir` change - a refused folder never receives writes. A
  folder with other files and no TimeLedger data is refused rather than mixed (the
  dialog can create a new folder); one with TimeLedger files but no `meta.json` is
  "partial" and refused (every folder saved since meta.json existed has one).
  `hasAppData` now knows every document, so a projects-only folder gets its startup
  backup and is adopted, not overwritten.
- **Backups complete or not at all:** copied into `.incomplete-<name>` (a name the
  backup list never counts) and renamed when done.
- **One change, one save:** one IPC call (`saveChanges`) replaced `saveDoc` /
  `saveDays`; main writes temp files (fsync), a journal, then renames days first and
  settings / bookings last, and finishes an interrupted journal at the next load or
  save. Chosen over "order only" because no order is safe for every change (new
  projects + new days vs. removed projects + old days); the journal makes it
  all-or-nothing, the order only shortens the window. `fsync` before every rename;
  exported files are written atomically too.
- **Changed on disk:** per file mtime / size / text hash from the last read or write
  (in memory). A file changed since (or one that appeared) is not overwritten: the
  save writes nothing, keeps our version as `<name>.conflict-<time>.json` and the
  renderer stops saving and asks Reload from disk / Keep my version / Decide later.
  Chosen over merging (a merge of day files can silently pick wrong hours) and over a
  lock file (OneDrive syncs lock files late, and the owner never has two PCs open at
  once). A same-text touch by the sync client is no conflict.
- **Missing folder / damaged pointer:** reported with the path on the load error
  screen (Try again, Choose another folder...), no silent empty start in the default
  folder, no startup backup; the damaged pointer file is no longer renamed aside. A
  folder that disappears while running is not recreated by a save.
- **One validator** (`@shared/dataCheck`) for the data folder on load, backup files,
  area files and the browser preview's backup import. Invalid data is refused as a
  whole with the place named (on load: see the follow-up below); the check accepts
  everything TimeLedger writes (the demo data and every test fixture pass), and an
  interval ending before it starts stays allowed because the rules already show it as
  an issue (stored data may hold one). Colours only "#hex" (a `url(...)` colour could
  make Windows contact a network share).
- Not done here (other packages): spellcheck, URL schemes of external links,
  import and number findings.
- **Follow-up the same day: the check on load does not block.** First the data folder
  was strict too (a file failing the check stopped the start). The planning chat ran
  `loadAll` on copies of every real folder and backup on this PC - all passed - but
  the owner's large data set (old SAP years, bookings) is on another PC and could not
  be tried. The risk of the app refusing the owner's own data after an update was
  judged worse than opening a file with an odd value as before. So on load the check
  now only reports: the data is opened as before, a notice names file and place, and
  the folder is backed up before the first save. Unreadable JSON (moved aside) and a
  newer format version still stop as before; backup files, area files and the
  move-folder target stay strict.

## 2026-12-02 - `manualCredit` on a day without a format bump

Days may carry an optional `manualCredit` (time credited by hand, see
`docs/history/time-rules.md` of the same date). It is a new optional field: older days
load unchanged and an older app ignores it, so the format version stays 2. The data
check accepts only the keys `frameStart` / `frameEnd` / `break` with `"all"` or whole
minutes 1-1440. A day holding only a credit is not kept: without times nothing is
taken, so the credit would mean nothing.
