# Conventions

## Units (most important rule)

| Type           | Meaning                                   | Example            |
| -------------- | ----------------------------------------- | ------------------ |
| `IsoDate`      | calendar date string `YYYY-MM-DD`         | `'2026-11-13'`     |
| `ClockMinutes` | time of day, minutes since midnight       | 07:30 -> `450`     |
| `Minutes`      | duration in whole minutes                 | 30 min -> `30`     |
| `Hc`           | duration in hundredths of an hour         | 8.5 h -> `850`     |
| `WeekdayIndex` | 0 = Monday ... 6 = Sunday                 | Friday -> `4`      |

- Hours are **never** stored or summed as floating point. Convert only at the edge:
  parse user input to `Hc`, format `Hc` for display. Helpers: `src/shared/util/hc.ts`.
- Variables and fields holding `Hc` end in `Hc` (`targetHc`, `unassignedHc`); minutes
  end in `Min`.
- Clock intervals are converted to credited hours the way the time system does it:
  sum whole minutes first, then `Hc = round(minutes * 100 / 60)` (half up).
- Dates are plain strings. Never use `Date` for storage and never use UTC conversions
  (`toISOString`) to derive a calendar date. Helpers: `src/shared/calendar/`.
- Weeks are ISO weeks (Monday start, week 1 contains Jan 4).

## Code layout

- `src/shared/` - pure TypeScript. No imports from `electron`, `react`, `node:*` or
  the DOM. Everything here must be unit-testable. Tests sit next to the code as
  `*.test.ts`.
- `src/main/` - Electron main process: window, file storage, dialogs, IPC handlers.
- `src/preload/` - exposes the API from `src/shared/ipc.ts` as `window.timeledger`.
- `src/renderer/` - React UI.
  - `ui/` reusable, feature-agnostic components and the design tokens.
  - `common/` shared components that know the domain (hours, projects, save state).
  - `data/` API bridge, the app store, derived-data hooks.
  - `app/` shell (sidebar, top bar, navigation, view registry, shortcuts).
  - `features/<name>/` one folder per screen/feature. A feature may import from
    `ui/`, `common/`, `data/`, `i18n/`, `@shared/*`, `app/navStore.ts` (navigation
    only) and its own folder - **never from another feature** and nothing else from `app/`.
    Shared needs move to `ui/`, `common/`, `data/` or `@shared`.
  - `i18n/` dictionaries, `useT()`, `useFormat()`, language store. Everything in
    `src/renderer/` may import it; it imports nothing from the other renderer folders.
- Import aliases: `@shared/...` and `@renderer/...`.

## Style

- TypeScript strict. No `any`; use `unknown` and narrow.
- Named exports only (no default exports). One React component per file,
  file name = component name (`WeekCard.tsx`). Non-component files are camelCase.
- Each folder that others import from has an `index.ts` listing its public exports.
- Every file starts with a short comment saying what it is for. Comment the *why*
  of non-obvious logic; do not narrate obvious code.
- Styling: plain CSS with CSS Modules (`Component.module.css`) using the design
  tokens from `src/renderer/ui/styles/tokens.css`. No hard-coded colors or pixel
  font sizes in feature CSS. See `docs/DESIGN.md`.
- State changes go through store actions (`src/renderer/data/`); components never
  call `window.timeledger` directly.
- Formatting: Prettier (`npm run format`), no semicolons, single quotes.

## Texts and languages

Details and the German glossary: `docs/features/languages.md`.

- No user-visible text in components: add it to `src/renderer/i18n/en/<area>.ts` and
  the same key to `i18n/de/<area>.ts`, then `t('area.key', { param })`. Keys are
  English camelCase paths grouped by area.
- Numbers and dates only through `useFormat()` (or `HoursValue` / `HoursInput`), never
  `formatHc` / `toFixed` / hand-written month names in a component.
- Pure logic that produces text takes the language as its **first parameter**
  (`fn(lang, ...)`) and uses `translate(lang, key)` / `formatFor(lang)`.
- Undo steps are keys of the `undo` area (`commit('editTimes', ...)`).

## Data safety

- Data files are written atomically (temp file + rename) by `src/main/storage/`.
- Changing the shape of a stored type requires: bump `DATA_FORMAT_VERSION`, add a
  migration in `src/main/storage/`, note it in `docs/history/data-storage.md`.
