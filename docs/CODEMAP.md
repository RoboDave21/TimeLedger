# Code map

Where to find what. Open only the rows your change touches.
Keep this file up to date whenever files are added, moved or removed.

## Foundation

| Area                      | Files                                                         | Doc                     |
| ------------------------- | ------------------------------------------------------------- | ----------------------- |
| Data model (types)        | `src/shared/types/*.ts` (start at `index.ts`)                 | `docs/ARCHITECTURE.md`  |
| Factory defaults          | `src/shared/defaults.ts`                                      | -                       |
| Main <-> UI API contract  | `src/shared/ipc.ts`, `src/preload/index.ts`, `src/preload/api.d.ts` | `docs/ARCHITECTURE.md` |
| App window / startup      | `src/main/index.ts`                                           | -                       |
| UI entry                  | `src/renderer/index.html`, `src/renderer/main.tsx`, `src/renderer/app/App.tsx` | -      |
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

## Features

_(filled in as features are built)_

| Feature | UI | Logic | Doc | History |
| ------- | -- | ----- | --- | ------- |
