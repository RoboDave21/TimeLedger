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
- The contract between them is `TimeLedgerApi` in `src/shared/ipc.ts`.
- All business rules live in `src/shared/` as pure functions, so they can be tested
  without starting the app and reused on both sides.

## Data model

Defined in `src/shared/types/` (start with `index.ts`). In short:

- `DayEntry` - one calendar day: clock intervals, optional absence, optional manual
  override, note, and `allocations` (hours per project).
- `Project` / `Category` - what hours are booked to. A project's `code` is the SAP
  receiver (PSP element or cost center).
- `Settings` - profile, weekly target hours, time rules, flextime/vacation setup,
  booking format, UI options.
- `Holiday`, `Adjustment` (manual balance corrections), `BookingRecord` (what was
  already entered in SAP).

Everything derived (credited hours, unassigned hours, flextime balance, vacation
left, booking tables, statistics) is **computed, never stored**.

## Storage

One folder with human-readable JSON files:

```
<dataDir>/
  settings.json  projects.json  holidays.json  adjustments.json  bookings.json
  days-2026.json  days-2027.json  ...        (one file per calendar year)
  backups/<timestamp>/...                    (automatic daily copy, last 14 kept)
```

- Default location: `%APPDATA%/TimeLedger/data`. In development: `<repo>/.dev-data`.
  The user can move it (e.g. into a synced folder) in Settings.
- The whole data set is small (a few hundred KB per year), so it is loaded completely
  at startup and saved per document shortly after each change.

## Data flow in the UI

```
user action -> store action (src/renderer/data) -> new in-memory state
                                              └-> debounced save via window.timeledger
components <- derived-data hooks (pure functions from src/shared) <- state
```

## Browser preview mode

`npm run dev:web` serves only the UI in a normal browser. There is no main process
then, so `src/renderer/data/api.ts` falls back to an in-memory API filled with demo
data (`src/shared/demo/`). Use it to look at screens quickly and for automated UI
checks. Real data is only available in the Electron app.

## Packaging

`npm run dist` uses electron-builder (`electron-builder.yml`) to create a per-user
installer and a portable exe in `release/`. Neither needs administrator rights.
