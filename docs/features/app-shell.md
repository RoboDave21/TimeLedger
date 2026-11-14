# App shell

The frame around all screens: startup, sidebar, top bar, view switching, global
shortcuts and theming. Code: `src/renderer/app/`. Decisions: `docs/history/design.md`.

## In plain language

- At startup the app loads all data (`initStore()`), shows a short loading state,
  or a full-page error with "Try again" if loading fails.
- On the left is the **sidebar** with the six screens, undo/redo, the save status,
  the theme switch, the language menu (System / English / Deutsch) and a button to
  collapse it to icons (remembered).
- At the top is the **top bar**: the screen title, room for the screen's own
  controls, and two always-visible figures: **Flextime** balance today and
  **Vacation** left in the current vacation year (Settings > Vacation sets its start). (There is no "To assign" figure: hours not on a
  project are a normal remainder that stays on the own cost center, see
  `docs/features/timesheet.md`.)
- Below is the current screen. If a screen crashes, only that screen shows an
  error with "Reload view"; everything else keeps working.

## Structure

```
App.tsx              initStore once, theme, language, loading/error/shell
└ AppShell.tsx       layout; mounts ToastViewport + ConfirmHost; global shortcuts
  ├ Sidebar/         Sidebar.tsx (nav from the registry), SidebarFooter.tsx
  │                  (SaveIndicator, undo/redo, theme, collapse), LanguageMenu.tsx,
  │                  useSidebarCollapsed.ts
  ├ TopBar/          TopBar.tsx (title, view slot, chips), StatusChips.tsx,
  │                  StatusChip.tsx, useStatusFigures.ts (the two numbers)
  ├ Banner           when systemInfo.corruptFiles is non-empty
  └ <main>           ViewErrorBoundary key={viewId} > the view component
views.ts             the view registry (single place where screens are listed)
navStore.ts          { view, params, goTo } (Zustand)
shortcuts.ts         all global keyboard shortcuts
theme.ts             data-theme handling, cached preference
StartupScreens.tsx   loading and load-error screens
ViewErrorBoundary.tsx
```

## Navigation

`useNav((s) => s.view)` / `goTo(view, params?)` from `src/renderer/app/navStore.ts`.
`ViewId` = `timesheet | booking | insights | projects | import | settings | gallery`.
`params.date` asks a view to show a day (the timesheet selects that day's month and opens its week; the booking
screen opens that day's month, or with `params.periodKind` 'day' / 'week' that day or ISO week;
with `params.wholeWeek` the timesheet highlights the "Whole week" column of that day's week
instead of the day - used by SAP Booking's links to week-level hours).
`params.section` opens a Settings section (e.g. 'booking'). `params.projectId` makes the
Projects screen open that project's edit dialog (Insights' side panel). `params` is a
new object on every `goTo`, so use it as an effect dependency to react even to the
same date twice. Features may import `navStore.ts` - it is the only file in `app/`
they may import (everything else there imports the features).

## How to add a view

1. Create `src/renderer/features/<name>/<Name>View.tsx` exporting `<Name>View`.
2. Add its id to `ViewId` in `navStore.ts`.
3. Add one line to `VIEWS` in `views.ts`: `{ id, labelKey, icon, component, shortcut?,
   devOnly?, fullBleed? }` - `labelKey` is a dictionary key (`shell.views.<id>`, in
   `i18n/en/shell.ts` and `i18n/de/shell.ts`). The sidebar, the title and the
   shortcut follow from it.
4. Update `docs/CODEMAP.md`.

The content area is a scroll container with page padding (`--space-5` top,
`--space-6` sides). It always keeps the room of its vertical scrollbar
(`scrollbar-gutter: stable`), so a page does not shift sideways when a scrollbar
appears (e.g. when a section is expanded). Set `fullBleed: true` for views that draw edge to edge (e.g. a
grid with its own sticky headers) and handle padding yourself.

## Top-bar slot

A view puts controls next to the title with
`<TopBarActions>...</TopBarActions>` (from `@renderer/common`). They are rendered
into the top bar via a portal and disappear with the view. Keep them compact
(`size="sm"` buttons, a SegmentedControl, a date navigator).

## Keyboard shortcuts (`shortcuts.ts`)

| Keys | Action |
| ---- | ------ |
| Ctrl+1 ... Ctrl+6 | Timesheet, Booking, Insights, Projects, Import, Settings (from `VIEWS[].shortcut`) |
| Ctrl+Z | Undo |
| Ctrl+Y, Ctrl+Shift+Z | Redo |

- Nothing fires while a modal dialog is open (`hasModalLayer()`).
- Undo/redo are left to the text field when focus is in a field with its own pending
  edit: `HoursInput`/`ClockInput` report this with `data-pending="true"`; for other
  text fields it means "the value changed since the field got focus".
- View-specific shortcuts belong in the view (a `keydown` handler on its root), not here.

## Theming (`theme.ts`)

- `settings.ui.theme` is `'system' | 'light' | 'dark'`. The shell sets
  `<html data-theme="light|dark">`; `tokens.css` holds both value sets. `system`
  follows the Windows setting live (`prefers-color-scheme`).
- No flash at startup: the last preference is cached in localStorage and applied in
  `main.tsx` before React renders; `index.html` declares `color-scheme: light dark`.
  The settings value takes over once the data has loaded.
- The sidebar button cycles System -> Light -> Dark (`updateUi`). Like every
  settings change this is one undo step.

## Language

- `settings.ui.language` is `'system' | 'en' | 'de'`; `system` means German when the
  Windows / browser language starts with "de", otherwise English. Like the theme, the
  last preference is cached in localStorage and applied in `main.tsx` before React
  renders (`<html lang>` is set too); the settings value takes over once data loaded.
- The language button in the sidebar footer opens a menu System / English / Deutsch
  (`LanguageMenu.tsx`, `updateUi`, one undo step). Every text of the shell comes
  from the dictionaries, see `docs/features/languages.md`.
- Undo/redo tooltips show the step's name in the current language ("Rückgängig:
  Zeiten bearbeiten"); shortcut key caps read "Strg" in German.

## Dev-only

The **UI gallery** (`features/gallery/`) is registered with `devOnly: true`: visible
in `npm run dev` and the browser preview, hidden in the packaged app. The browser
preview also shows a "Demo data" badge next to the title.
