# Architecture

## The three parts of an Electron app

```
┌────────────────────────┐   window.timeledger.*    ┌──────────────────────────┐
│ renderer (src/renderer)│ ───────────────────────▶ │ main (src/main)          │
│ React UI in a browser  │   via preload bridge     │ Node.js: files, dialogs  │
│ window, no file access │ ◀─────────────────────── │ clipboard, Excel import  │
└────────────────────────┘        results           └──────────────────────────┘
            │                                                    │
            └──────────── both import src/shared ────────────────┘
                 (types, time rules, booking logic - pure TS)
```

- The **renderer** holds all data in memory in one store and renders the screens.
- The **main process** only loads/saves JSON files and provides OS features.
- The contract between them is `TimeLedgerApi` in `src/shared/ipc.ts`. Every handler
  (`src/main/ipc/register.ts`, `dropHandlers.ts`) first checks the sender
  (`src/main/ipc/sender.ts`): only the main frame of the main window, showing the
  app's own screen files (or the dev server in `npm run dev`), gets an answer. New
  handlers registered elsewhere must call `expectAppPage(event)` too. The other
  locks of the window (links, permissions, CSP, DevTools, fuses):
  `docs/features/app-shell.md`, "Security".
- All business rules live in `src/shared/` as pure functions, so they can be tested
  without starting the app and reused on both sides.

## Data model

Defined in `src/shared/types/` (start with `index.ts`). In short:

- `DayEntry` - one calendar day: clock intervals, optional absence, optional
  taken-over worked value (`workedOverrideHc`) with where it came from
  (`workedOverrideSource`; for a SAP value also SAP's core-time violation when it
  explains the gap, `workedOverrideCoreTimeHc`), note, and `allocations` (hours per project).
- `Project` / `Category` - what hours are booked to. A project's `code` is the SAP
  receiver (PSP element or cost center). A project may have `subPositions` (AF
  projects: name + number ending); hours and bookings then refer to `projectId` +
  `subPositionId` (a "target", `@shared/projects`), and the full receiver is derived.
- `Settings` - profile, weekly target hours, time rules, flextime/vacation setup,
  booking format, UI options.
- `Holiday`, `Adjustment` (manual balance corrections), `BookingRecord` (what was
  already entered in SAP).
- `SapMonthBalance` - SAP's printed flextime / vacation balances of a month, kept from
  imported time statements so they can always be compared (read values, never computed).
- `WeekAllocationsDoc` - hours assigned to a project for a whole week segment (the
  days of an ISO week inside one calendar month), keyed by the segment's first date;
  never spread over the days.

Everything derived (credited hours, unassigned hours, flextime balance, vacation
left, booking tables, statistics) is **computed, never stored**.

## Storage

One folder with human-readable JSON files:

```
<dataDir>/
  settings.json  projects.json  holidays.json  adjustments.json  bookings.json
  weekAllocations.json                       (project hours for a whole week segment)
  sapBalances.json                           (SAP's monthly balances from imported statements)
  days-2026.json  days-2027.json  ...        (one file per calendar year)
  meta.json                                  (data format version)
  backups/<YYYY-MM-DD_HHmmss>/...            (copy at startup, at most every 20 h, last 14 kept)
```

- Default location: `%APPDATA%/TimeLedger/data`. In development: `<repo>/.dev-data`
  (and a separate `%APPDATA%/TimeLedger-dev` for app settings). The user can move it
  (e.g. into a synced folder); `<userData>/config.json` then points to it.
- The whole data set is small (a few hundred KB per year), so it is loaded completely
  at startup and saved per document/year shortly after each change.
- Details: `docs/features/data-storage.md`.

## Data flow in the UI

```
user action -> store action (src/renderer/data/actions) -> commit() -> new `data` + undo step
                                                                   └-> persistence: ~400 ms later
                                                                       one saveChanges with every
                                                                       document/year whose object
                                                                       identity changed (one batch)
components <- derived-data hooks (src/renderer/data/derived, pure functions from src/shared) <- state
```

- Updates are immutable with structural sharing: unchanged documents, years and days
  keep their object identity. Undo stores plain references; saving and memoised hooks
  compare identities.
- Before the window closes, main asks the renderer to flush (`onBeforeClose`) and
  waits up to 3 s. Details: `docs/features/app-store.md`.

## Browser preview mode

`npm run dev:web` serves only the UI in a normal browser. There is no main process
then, so `src/renderer/data/api.ts` falls back to an in-memory API filled with demo
data (`src/shared/demo/`), kept in localStorage so edits survive a reload (open the
page with `?reset` for fresh demo data). Use it to look at screens quickly and for automated UI
checks. Real data is only available in the Electron app.

## Packaging and updates

`npm run dist` uses electron-builder (`electron-builder.yml`) to create a per-user
installer and a portable exe in `release/`. Neither needs administrator rights.

Releases are built by GitHub Actions from a version tag (`docs/RELEASING.md`) into the
private repository `RoboDave21/timeledger-releases`. An installed copy updates in two
layers (`docs/features/updates.md`): the whole program through electron-updater, only
when main / preload / packages changed, and in every release a small package of the
screen files (`out/renderer`), unpacked into `<userData>/screen/<version>/`. The window
then loads the newest working package instead of the bundled `out/renderer`
(`src/main/updates/screenLoader.ts`), but only one built for exactly this program
version; the bundled copy is the last fallback. Updates never touch the data folder.

The packaged exe has Electron fuses set (`electron-builder.yml` `electronFuses`): no
`ELECTRON_RUN_AS_NODE`, no `NODE_OPTIONS`, no `--inspect`, code only from `app.asar`,
`app.asar` checked against the hash electron-builder writes into the exe. The screen
packages in `<userData>/screen/` are outside `app.asar` and not covered by that check;
they are checked by SHA-512 when downloaded (`docs/features/updates.md`).
