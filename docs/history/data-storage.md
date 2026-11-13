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
