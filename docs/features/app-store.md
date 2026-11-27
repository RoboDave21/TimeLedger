# App store: in-memory data, actions, hooks, undo

How the UI holds and changes data. Code: `src/renderer/data/`. Screens import
everything from `@renderer/data`.

## In plain language

- At startup all data is loaded into memory once (`initStore()`).
- Screens **read** through hooks (`useDayComputed`, `useFlextimeBalance`, ...) and
  **change** data only through actions (`setIntervals`, `addProject`, ...).
- Every change is saved automatically ~400 ms later; `useSaveState()` tells the UI
  whether everything is on disk.
- Every action is one undo step (`useUndoRedo()`); loading or importing data clears
  the undo history.

## Store shape (`store.ts`)

```ts
useAppStore: {
  status: 'loading' | 'ready' | 'error'
  errorMessage?: string
  data: AppData              // settings, projects, holidays, adjustments, bookings, weekAllocations, days
  systemInfo: SystemInfo | null
  today: IsoDate             // kept current (checked every minute and on window focus)
  saveState: 'saved' | 'pending' | 'saving' | 'error' | 'conflict'
  saveProblem?: string       // message of the last failed save (coded storage error or text)
}
```

**Immutability rule:** an update creates new objects only for what changed (the day,
its year map, `days`, `data`); everything else keeps its identity. Persistence finds
changed files by comparing identities, undo stores plain references, and hooks
memoise on them. Never mutate `data` in place.

## Actions (`actions/`)

Plain functions. Invalid input (bad date, fractional hours, unknown project) throws;
a call that would change nothing returns `false` and records no undo step.

| Action | What it does |
| ------ | ------------ |
| `updateDay(date, updater, label?)` | General day update; an entry that ends up empty is removed |
| `setIntervals(date, intervals)` | Clock intervals, stored sorted by start |
| `setAbsence(date, absence?)` | Whole/partial day absence; `undefined` clears |
| `setAbsenceRange(range, type)` -> plan | Whole-day absence on the working days of a range (`planAbsenceRange`: weekends and holidays left out, days with clock times, taken-over worked hours or project hours skipped, another absence replaced); one undo step; returns the applied plan (`days`, `skipped`, `replaced`, `hc`, `vacationYears`) |
| `setWholeDayAbsence(date, type)` | Makes a day a whole-day absence: removes its clock times, project hours and worked hours from the time system; one undo step (`wholeDayAbsence`) that restores everything |
| `setWorkedOverride(date, hc?)` | Worked hours as the time system credited them; `undefined` returns to the rules (the day panel only offers the reset) |
| `takeSapTimes(days)`, `takeSapValue(date, workedHc)`, `takeSapTransfer(transfer)` | Fixes of the SAP time statement check: replace clock intervals (`sapTakeTimes` / `sapTakeAllTimes`), set `workedOverrideHc` (`sapTakeValue`), add a flextime correction (`sapTakeTransfer`); each one undo step (`actions/sapStatementActions.ts`) |
| `takeSapCarryOver(startYear, hc)` | SAP check "Übertrag anpassen": sets the carry-over into the vacation year starting in `startYear` (0 removes it); one undo step `sapTakeCarryOver` |
| `setDayNote(date, note)` | Day comment; empty removes it |
| `setAllocation(date, projectId, hc)` | Project hours of a day; 0 removes; duplicate rows are merged |
| `setAllocationNote(date, projectId, note)` | Note of a project row |
| `fillRemaining(date, projectId)` | Adds min(day's rest, week segment's rest) to a project; returns the hours added |
| `clearAllocations(date)` | Removes all project rows of a day |
| `setWeekAllocation(segmentStart, projectId, hc)` | Week-level hours of a project (whole week segment, no day); 0 removes; throws for a date that is not a segment start |
| `setWeekAllocationNote(segmentStart, projectId, note)` | Note of a week-level row |
| `clearWeekAllocations(segmentStart)` | Removes the segment's week-level rows (day hours stay) |
| `fillWeekRemaining(segmentStart, projectId)` | Adds the segment's whole rest as week-level hours; returns the hours added |
| `swapRowTarget(segment, from, to)` | "Change project" of a week row: the segment's own days and its week-level hours of `from` move to `to` with their notes (added up where `to` has hours; both notes kept); the other month's days and the booking records stay; one undo step |
| `applyDayEntries(entries, label)` | Bulk replace for imports; one undo step, any years; missing holiday years of those dates are generated in the same step |
| `applyLegacyImport(result, options)` -> plan or null | Old Excel workbook: projects, days, holidays, profile, flextime start as one undo step (`importWorkbook`); `planLegacyImportNow`, `defaultLegacyImportOptions`, `isEmptyLegacyPlan` for the preview |
| `addProject(input)` -> id, `updateProject`, `setProjectStatus`, `togglePinned` | Projects |
| `deleteProject(id)` | Refuses (`false`) while a day, week-level row or booking refers to it |
| `addCategory` -> id, `updateCategory`, `moveCategory(id, 'up'/'down')` | Categories |
| `deleteCategory(id)` | Refuses (`false`) while projects use it |
| `updateSettings(updater)` and `updateProfile`, `updateUi`, `updateBookingSettings`, `updateTimeRules`, `updateFlextimeSettings`, `updateVacationSettings`, `setTargetHcByWeekday` | Settings |
| `ensureHolidayYears(years)` | Generates missing holiday years; **no** undo step (applied to history too) |
| `addHoliday`, `removeHoliday`, `regenerateHolidayYear(year)` | Holiday list |
| `addAdjustment(kind, input)` -> id, `updateAdjustment(kind, id, patch)`, `removeAdjustment(kind, id)` | Flextime/vacation corrections |
| `addBookingRecord(record)`, `removeBookingRecord(id)` | "Entered in SAP" records (also correcting records; the Booking screen wraps them in `batch('acceptBookingChanges' / 'removeBooking', ...)`) |
| `initStore()` | Load, generate holiday years, start saving and the date watch (safe to call twice) |
| `replaceAllData(data)` | Replace everything; clears history |
| `replaceAllWithBackup(data)` -> backup name | "Import from a backup file": a folder backup first (throws and changes nothing when it fails), then `replaceAllData` |
| `exportDataArea(area, fileName)`, `pickDataAreaFile()`, `importDataArea(file, replace)` -> preview, `deleteDataArea(scope)`, `backupBeforeChange()` | Settings > Data > Your data: the file of one area, the window's file picker, apply a file (one undo step, with the holiday years of its days), delete an area or everything (one undo step), the backup before (folder name, null in the browser preview); `docs/features/data-areas.md` |
| `reloadFromDisk()` | Re-read the data folder (after moving it) |
| `openDataFolder`, `moveDataFolder`, `chooseFolderAfterLoadError`, `createBackupNow`, `exportBackupFile(fileName)`, `importBackupFile`, `readClipboardText`, `writeClipboardText`, `saveTextFile`, `pickLegacyExcel`, `pickSapStatement` | OS features. `moveDataFolder` / `createBackupNow` save first and refuse (`saving.refused.*`) while saving fails; `exportBackupFile` writes the data in memory (works then too); `moveDataFolder` takes the new folder's data as main loaded it (`applyFolderSwitch`) |

Also exported: `undo()`, `redo()`, `batch(label, fn)` (several actions as one undo
step), `flushNow()`.

## Hooks (`derived/`)

| Hook | Returns |
| ---- | ------- |
| `useToday()` | today's date |
| `useSettings()` | settings document |
| `useLoadStatus()` | `{ status, errorMessage }` |
| `useSystemInfo()` | app version, data folder, corrupt files |
| `useSaveState()` | save indicator state |
| `useUndoRedo()` | `{ canUndo, canRedo, undoLabel, redoLabel, undo, redo }` |
| `useDayContext()` | settings + holiday map + today for `computeDay` |
| `useDayEntry(date)` | stored entry or `undefined` |
| `useDayComputed(date)` | `DayComputed` of one day |
| `useWeekComputed(monday)` | 7 `DayComputed`, Monday first |
| `useRangeComputed(range)` | `DayComputed` for every day of a range |
| `useFlextimeBalance(upTo?)` | balance at the end of `upTo` (default today) |
| `useVacationSummary(startYear?)` | vacation account of a vacation year (default: the one containing today) |
| `useBookedIndex()` | hours booked in SAP per (date, project) |
| `useDayBookingStatus(date)` | `'none' / 'partial' / 'booked' / 'changed'` |
| `useWeekAllocations(segmentStart)` | week-level rows of a segment (stable empty list when none) |
| `useProjects()`, `useProjectsById()` | all projects / by id |
| `useCategories()`, `useCategoriesById()` | categories in display order / by id |
| `useActiveProjects()` | active projects by category order, then name |
| `useProjectUsage()` | total hours, first/last date, day count per project (day and week-level hours) |
| `useRecentProjectIds(before, lookbackDays)` | recently used active project ids |

Pure versions for tests and non-React code: `entryOf`, `dayContextOf`,
`rangeComputed`, `weekRangeFrom`, `countDays`, `byId`, `sortedCategories`,
`activeProjectsSorted` (`derived/selectors.ts`).

## How saving works (`persistence.ts`)

- Remembers the `data` object that is on disk. ~400 ms after the last change it
  compares each document and each year with it **by identity** and sends the ones
  that differ as **one change** (`saveChanges`; main writes it as one batch, an
  emptied year deletes its file; `docs/features/data-storage.md`).
- Only one save runs at a time; changes made during a save are saved right after.
- `flushNow()` resolves **true** when everything is on disk and **false** when saving
  failed - callers that copy the folder (backup, move) or close the window check it.
- On error `saveState` becomes `'error'`; the next change (or `flushNow()`) retries.
- Files changed on disk since they were read (the other PC via OneDrive) give
  `'conflict'`: nothing is saved automatically until the user picks "Keep my
  version" (`keepMyVersion()`, overwrite) or "Reload from disk" (`reloadFromDisk()`)
  in `app/ConflictDialog.tsx`.
- Window close: `closeGuard.ts` (registered by `initStore`) commits the focused
  input, saves and answers main; see "Save on close" in `docs/features/data-storage.md`.
  Also flushes on `beforeunload` and when the page becomes hidden (best effort).

## How undo works (`history.ts`)

- `commit(label, recipe)` is the one way actions change data: it stores the previous
  `data` reference as a step (max 100) and clears redo.
- `undo()` / `redo()` swap the reference; persistence saves the result like any edit.
- `batch(label, fn)` turns several actions into one step.
- `commitSilently(recipe)` (holiday generation only) changes data without a step and
  applies the same change to all stored steps, so undo never removes it.

## How to add an action

1. Pick the file in `actions/` for the area (or add a small new one).
2. Validate input with the helpers in `actions/validate.ts`.
3. Call `commit('Label for undo', (data) => newData)`; return `data` itself when
   nothing changes. Build `newData` with spreads, never mutate.
4. Export it from `actions/index.ts` and add a line to the table above.
5. Add a test next to it (`*.test.ts`, use `setupStore()` from `testSetup.ts`).
