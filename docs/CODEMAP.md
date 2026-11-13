# Code map

Where to find what. Open only the rows your change touches.
Keep this file up to date whenever files are added, moved or removed.

## Foundation

| Area                      | Files                                                         | Doc                     |
| ------------------------- | ------------------------------------------------------------- | ----------------------- |
| Data model (types)        | `src/shared/types/*.ts` (start at `index.ts`)                 | `docs/ARCHITECTURE.md`  |
| Factory defaults          | `src/shared/defaults.ts`                                      | -                       |
| Main <-> UI API contract  | `src/shared/ipc.ts`, `src/preload/index.ts`, `src/preload/api.d.ts` | `docs/ARCHITECTURE.md` |
| UI entry                  | `src/renderer/index.html`, `src/renderer/main.tsx`, `src/renderer/app/App.tsx` (temporary data smoke test) | -      |
| Demo data                 | `src/shared/demo/` (see below)                                | -                       |
| Build / tooling config    | `electron.vite.config.ts`, `vite.web.config.ts`, `vitest.config.ts`, `tsconfig*.json`, `electron-builder.yml` | `README.md` |

## Shared logic (src/shared)

Pure TypeScript, tests next to the code (`*.test.ts`). Each folder has an `index.ts`.

| Area | Files | Doc | History |
| ---- | ----- | --- | ------- |
| Units: hours, clock times, ids | `util/hc.ts`, `util/clock.ts`, `util/id.ts` | `docs/CONVENTIONS.md` | - |
| Dates, ISO weeks, formatting | `calendar/dates.ts`, `calendar/dateFormat.ts`, `calendar/isoWeek.ts` | `docs/CONVENTIONS.md` | - |
| Holidays (Austria) | `calendar/holidaysAT.ts`, `calendar/holidayLookup.ts` | `docs/features/time-rules.md` | `docs/history/time-rules.md` |
| Day rules (credited hours) | `rules/context.ts`, `rules/intervals.ts`, `rules/dayComputation.ts`, `rules/range.ts` | `docs/features/time-rules.md` | `docs/history/time-rules.md` |
| Flextime / vacation balances | `rules/flextime.ts`, `rules/vacation.ts` | `docs/features/time-rules.md` | `docs/history/time-rules.md` |
| Booking periods and labels | `booking/period.ts` | `docs/features/booking-logic.md` | `docs/history/booking.md` |
| Booking table, booked state | `booking/aggregate.ts`, `booking/booked.ts`, `booking/text.ts` | `docs/features/booking-logic.md` | `docs/history/booking.md` |
| Copy for SAP (TSV) | `booking/clipboard.ts` | `docs/features/booking-logic.md` | - |
| Statistics | `stats/totals.ts`, `stats/series.ts`, `stats/projectUsage.ts`, `stats/allocationTotals.ts` | `docs/features/statistics-logic.md` | `docs/history/time-rules.md` |
| GFOS paste import | `importers/gfosPaste.ts`, `importers/gfosDiff.ts` | `docs/features/gfos-import.md` | - |
| Demo data | `demo/demoData.ts`, `demo/demoDays.ts`, `demo/demoAllocations.ts`, `demo/demoProjects.ts`, `demo/rng.ts` | - | - |
| Test builders | `demo/fixtures.ts` | - | - |

## Main process (src/main)

Storage is pure Node (tests next to the code, temp folders); only the files marked
(E) import Electron. Doc: `docs/features/data-storage.md`, history:
`docs/history/data-storage.md`.

| Area | Files |
| ---- | ----- |
| Startup (lock, data folder, backup, IPC, window) (E) | `index.ts`, `mainContext.ts`, `appPaths.ts` |
| Window, remembered size/position, save-on-close (E) | `window.ts`, `windowState.ts`, `closeHandshake.ts` |
| Safe JSON read/atomic write, timestamps | `storage/jsonFile.ts`, `storage/timestamp.ts` |
| Load/save the data folder, defaults merge | `storage/dataStore.ts`, `storage/normalize.ts` |
| Format version, migrations | `storage/migrate.ts` |
| Data folder location, pointer file | `storage/paths.ts` |
| Backups, single-file backup format | `storage/backup.ts`, `storage/backupFile.ts` |
| Move data folder | `storage/moveData.ts` |
| IPC handlers (E) | `ipc/register.ts`, `ipc/dataHandlers.ts`, `ipc/systemHandlers.ts`, `ipc/fileHandlers.ts`, `ipc/legacyHandlers.ts`, `ipc/dialogs.ts`, `ipc/validate.ts`, `ipc/types.ts` |
| Test helper (temp folders) | `storage/testDir.ts` |

## Renderer data layer (src/renderer/data)

Everything screens need is exported from `src/renderer/data/index.ts`. Doc:
`docs/features/app-store.md`, history: `docs/history/data-storage.md`.

| Area | Files |
| ---- | ----- |
| API access, browser-preview fallback | `api.ts`, `browserApi.ts`, `browserFiles.ts` |
| Store state | `store.ts` |
| Undo/redo, `commit`, `batch` | `history.ts` |
| Automatic saving | `persistence.ts` |
| Day actions (times, absence, note, import) | `actions/dayActions.ts`, `actions/dayData.ts` |
| Project hours of a day | `actions/allocationActions.ts` |
| Projects, categories | `actions/projectActions.ts`, `actions/categoryActions.ts` |
| Settings | `actions/settingsActions.ts` |
| Holidays, corrections, SAP booking records | `actions/ledgerActions.ts` |
| Load/replace data, `today` | `actions/dataActions.ts` |
| Folder, backups, clipboard, files | `actions/systemActions.ts` |
| Input checks | `actions/validate.ts` |
| Hooks for screens | `derived/useStoreState.ts`, `derived/useDayHooks.ts`, `derived/useLedgerHooks.ts`, `derived/useProjectHooks.ts` |
| Pure versions of the hooks | `derived/selectors.ts` |
| Error text cleanup | `errors.ts` |
| Test helper | `testSetup.ts` |

## Features

_(filled in as features are built)_

| Feature | UI | Logic | Doc | History |
| ------- | -- | ----- | --- | ------- |
