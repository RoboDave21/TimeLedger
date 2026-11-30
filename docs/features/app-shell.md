# App shell

The frame around all screens: startup, sidebar, top bar, view switching, global
shortcuts and theming. Code: `src/renderer/app/`. Decisions: `docs/history/design.md`.

## In plain language

- At startup the app loads all data (`initStore()`), shows a short loading state,
  or a full-page error with "Try again" if loading fails.
- On the left is the **sidebar** with the seven screens (Timesheet, Booking, Insights, Projects, Import, Check, Settings), undo/redo, the save status,
  the theme switch, the language menu (System / English / Deutsch) and a button to
  collapse it to icons (remembered).
- There is **no Windows title bar**. The top bar is the title bar: drag it (or the
  sidebar's top strip with the app icon and name) to move the window, double-click it to
  maximise. Windows draws its own minimise / maximise / close buttons in the top-right
  corner, in the colours of the theme; snapping and snap layouts work as usual.
- At the top is the **top bar**: the screen title, room for the screen's own
  controls, and two always-visible figures: **Flextime** balance today and
  **Vacation** hours left in the current vacation year (Settings > Vacation sets its
  start; in hours only, the tooltip names no days). (There is no "To assign" figure: hours not on a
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
navStore.ts          { view, params, past, future, arrival, goTo }, goBack /
                     goForward / goBackTo, useNavSnapshot (Zustand)
screenMemory.ts      how each screen was last left (snapshot params, scroll position)
useContentScroll.ts  reads / sets the content area's scroll position per screen
navInput.ts          back / forward: mouse side buttons, Alt+Left / Alt+Right,
                     the desktop window's app-command
shortcuts.ts         all other global keyboard shortcuts
theme.ts             data-theme handling, cached preference, Windows light/dark hook
themeToggle.ts       pure rules of the sidebar theme button (shown theme, toggle)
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

### Back and forward (like a browser)

- **Inputs:** the mouse back / forward side buttons, **Alt+Left** / **Alt+Right**
  (`navInput.ts`). Alt+arrow is left alone while the focus is in a text field, a
  select or editable text, and nothing happens while a modal dialog is open.
- **Mouse buttons, two ways:** in the page they arrive as `mouseup` with `button` 3
  (back) / 4 (forward); `mousedown`/`mouseup` are `preventDefault`ed so the browser
  preview does not leave the page. In the desktop app Windows also sends them (and the
  browser keys of some keyboards) as the window's `app-command`
  (`browser-backward` / `browser-forward`); `src/main/window.ts` forwards that over
  `NAVIGATE_CHANNEL` to `onNavigate` (preload) -> `onWindowNavigate` (data layer). When
  one press arrives both ways, the second one (same direction, other source, within
  400 ms) is ignored.
- **What is a history entry:** only a change of screen - the sidebar, Ctrl+1..7, or a
  link to another screen. Moving around *inside* a screen makes no entry: stepping
  periods (Booking, Insights), PageUp/PageDown or picking a month in the Timesheet,
  choosing a Settings section, a link to the same screen (the Timesheet's own date
  links). Instead the entry remembers how the screen was **left**, so Back returns to
  exactly that and one Back never just undoes one PageDown. At most 50 entries; a new
  screen after Back drops the way forward, as in a browser.
- **How a screen is remembered:** a view may register a snapshot with
  `useNavSnapshot(view, () => params)`; it is called whenever the screen is left and
  stored in the entry. Back / Forward navigate with those params (`params.restore`
  is the view's own opaque state). The same snapshot is what the sidebar brings back
  (see the next point). Today: Booking (period, switch, text, expanded
  rows, scroll position), Timesheet (month), Insights (period), Settings (section,
  via `params.section`), Import (the tab, also via `params.section`; a link can open
  a tab: `goTo('import', { section: 'projectList' })`). The other screens get no params and simply show their
  in-memory state; one-shot requests such as `projectId` (open a dialog) are never
  replayed.
- **Every screen keeps its place (until the app is restarted):** opening a screen
  **without params** - the sidebar, Ctrl+1..7, a plain `goTo('import')` - brings it
  back exactly as it was last left in this session: navStore hands it the params of
  its last snapshot (`screenMemory.ts`) and the content area's scroll position
  (`useContentScroll.ts`). So the Timesheet keeps its month (and, in its own store,
  expanded weeks and the open day panel), Insights its period and table choices,
  Booking everything incl. scroll, Import / Check their tab and whatever is loaded or
  previewed there, Projects its search / filter, Settings its section, and every
  screen its scroll position. A `goTo` **with params** asks for a specific place
  (`date`, `section`, `projectId`, ...) and gets exactly that, scrolled to the top;
  in-screen buttons such as the Timesheet's **Today** are unchanged. Back / Forward
  bring the entry's snapshot and the screen's last scroll position. Nothing of this
  is stored on disk or in localStorage: after an app start every screen starts at
  its start position. A view that restores its own scroll position per entry sets
  `ownScroll: true` in `views.ts` (Booking); the shell then leaves it alone.
- **"Back to ..." link:** a link that should offer the way back passes
  `params.from` (`'booking' | 'sapCheck' | 'insights'`). The Timesheet then shows a
  quiet link in its top bar - "Back to Booking" / "Zurück zur SAP-Buchung", "Back to
  the SAP check" / "Zurück zum SAP-Abgleich", "Back to Insights" / "Zurück zur
  Auswertung" (`features/timesheet/BackLink.tsx`). It does Back when the previous entry
  is that screen (so it looks as it was left), otherwise opens it (`goBackTo`).
  `sapCheck` leads to the Check screen. The
  link stays while the user moves inside the Timesheet and disappears once they go
  elsewhere through the sidebar or a shortcut (a `goTo` without params drops it);
  Forward brings it back with its entry. Links that pass `from`: Booking's source rows,
  over-assigned and changed-after-booking banners and "Open Timesheet"; the SAP check's
  day links; the uncredited-time days in Insights.

## How to add a view

1. Create `src/renderer/features/<name>/<Name>View.tsx` exporting `<Name>View`.
2. Add its id to `ViewId` in `navStore.ts`.
3. Add one line to `VIEWS` in `views.ts`: `{ id, labelKey, icon, component, shortcut?,
   devOnly?, fullBleed?, ownScroll? }` - `labelKey` is a dictionary key (`shell.views.<id>`, in
   `i18n/en/shell.ts` and `i18n/de/shell.ts`). The sidebar, the title and the
   shortcut follow from it.
4. Update `docs/CODEMAP.md`.

The content area is a scroll container with page padding (`--space-5` top,
`--space-6` sides; on a wide window more, see Content frame). It always keeps the room of its vertical scrollbar
(`scrollbar-gutter: stable`), so a page does not shift sideways when a scrollbar
appears (e.g. when a section is expanded). Set `fullBleed: true` for views that draw edge to edge (e.g. a
grid with its own sticky headers) and handle padding yourself (no view does today).

## Content frame (large screens)

The owner uses the app maximised on 2560 x 1440. Content stretched over ~2300 px
looked torn apart, so every screen lives in one **content frame**:

- The content is at most `--content-max-w` wide (1760 px, `ui/styles/tokens.css`).
  On a wider window the frame is centred in the room beside the sidebar; the sidebar
  stays at the window's left edge.
- A screen whose content is narrower (Projects, Import, Settings) stays
  **left-aligned inside the frame**, so the left edge is the same on every screen
  and switching screens never makes content jump.
- The **top bar follows the frame:** the title starts where the content starts and
  the Flextime / Vacation chips end where it ends (the bar's background and hairline
  still span the full width; the window buttons always keep their room).
- Below that width nothing changes: the normal page padding (`--space-6`).
- How: `.main` (`AppShell.module.css`) is a size container; each of its children
  (top bar, banner, content area) computes `--page-pad-x` = max(`--space-6`,
  (width - scrollbar room - `--content-max-w`) / 2). It is a registered length
  (`@property`), so views inherit the pixel value: the Timesheet stretches its year
  strip over the full width with it and uses it to keep clear of the day panel.
  Below 1150 px the top bar keeps its tighter left padding.

## Window title bar (desktop app)

- `src/main/window.ts` creates the window with `titleBarStyle: 'hidden'` and a
  `titleBarOverlay` (`src/main/titleBar.ts`): Windows draws the native minimise /
  maximise / close buttons over the right end of the top bar. Overlay height 51 px =
  `--topbar-h` minus the bar's bottom hairline, which stays visible under the buttons.
  The window title ("TimeLedger", taskbar / Alt+Tab) is unchanged.
- **Colours follow the theme:** `applyTheme` (`theme.ts`) runs on every theme change
  (startup, the sidebar toggle, Windows switching light/dark in "System"). After
  setting `data-theme` it reads `--color-surface` (button background) and
  `--color-text` (symbols) and calls `setWindowControlsColors` (data layer -> IPC ->
  `win.setTitleBarOverlay`). Before the UI has sent them, the window starts with the
  light or dark values matching Windows' setting. The browser preview ignores the call.
- **Hover shade follows the theme choice:** hovering minimise / maximise darkens them
  slightly in Light and lightens them in Dark (close turns red). Electron picks that
  shade from its own light/dark setting, not from our colours, so the same call also
  sets `nativeTheme.themeSource` to the theme preference (System / Light / Dark).
  This only touches native parts (button hover, tooltips, menus); the page sets its
  own `color-scheme`. Switching back to "System" may resolve the old theme for a
  moment; the `prefers-color-scheme` change that follows corrects it.
- **Drag area:** the top bar has `-webkit-app-region: drag`; its buttons, links,
  inputs, focusable elements, every child of the view slot and the status chips are
  `no-drag`. The sidebar's top strip (`.brand`, as high as the top bar) drags too.
  Floating layers are portalled to `<body>` and are all `no-drag` (`base.css`),
  because a drag area would otherwise swallow clicks on a menu or dialog lying over it.
- **Room for the buttons:** the bar's right padding comes from the Window Controls
  Overlay variables (`env(titlebar-area-x / -width)`), so the status chips end just
  left of the buttons. In the browser preview the variables do not exist and the
  fallback gives the normal padding. Below 1150 px window width the bar is tighter
  (smaller gaps, left padding and chip padding) so the views' top-bar controls still
  fit at 1024 px. Drawers start below the title strip and dialogs keep clear of it
  (`env(titlebar-area-height)`), so their close buttons are never under the window
  buttons.

## Top-bar slot

A view puts controls next to the title with
`<TopBarActions>...</TopBarActions>` (from `@renderer/common`). They are rendered
into the top bar via a portal and disappear with the view. Keep them compact
(`size="sm"` buttons, a SegmentedControl, a date navigator). The slot is a size
container named `topbar-slot`, so a view can drop labels with
`@container topbar-slot (max-width: ...)` when the room next to the status chips is
actually too small (Projects does this for New project).

## Keyboard shortcuts (`shortcuts.ts`)

| Keys | Action |
| ---- | ------ |
| Ctrl+1 ... Ctrl+7 | Timesheet, Booking, Insights, Projects, Import, Check, Settings (from `VIEWS[].shortcut`) |
| Ctrl+Z | Undo |
| Ctrl+Y, Ctrl+Shift+Z | Redo |
| Alt+Left / Alt+Right, mouse back / forward | Back / forward between screens (`navInput.ts`, see Navigation) |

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
- The sidebar button flips what is on screen: Light -> Dark -> Light (`updateUi`), so
  every click is visible. It works from what is shown (`resolveTheme`), so with
  "System" on a dark Windows the first click gives Light. Clicking it ends "follow
  Windows"; that stays selectable in Settings > Appearance (System / Light / Dark).
  The icon shows the theme on screen now (sun = light, moon = dark); the tooltip
  names it and the one a click gives, plus "follows Windows" while on System. The
  rules are pure functions in `themeToggle.ts` (tested). Like every settings change
  a click is one undo step.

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

## Security (desktop app)

What the window refuses, so that a page that does more than it should (a damaged
screen package, a bug) cannot reach further. Code: `src/main/security.ts`,
`src/main/ipc/sender.ts`, `src/shared/csp.ts`.

- **Links:** a link that wants a new window opens in the PC's default browser, and
  only when it is an `https:` address; every other kind (`file:`, `smb:`, `ms-...:`)
  is refused. No new window and no embedded view ever opens inside the app. Moving
  the window away from the app's page (a dropped file) stays locked as before.
- **Browser permissions:** all refused (camera, microphone, notifications, location,
  clipboard API, USB / HID / serial devices, ...). The app needs none: copying for
  SAP goes through the main process (`writeClipboardText`).
- **Who may call the main process:** every API call and every dropped-file call is
  answered only for the main frame of the main window, showing the screen files that
  were loaded (the copy inside the program or an update package,
  `updates/screenLoader.ts`) or the dev server's page in `npm run dev`. Anything else
  gets a refused call ("the call does not come from the app").
- **Content Security Policy:** scripts only from the app's files, inline styles
  allowed, images and fonts from the files or `data:`, no plugins (`object-src`), no
  `<base>` (`base-uri`), no forms sending anywhere (`form-action`). The policy is the
  meta tag in `src/renderer/index.html` *and* a header that the main process adds to
  every `file:` page it loads, so an update package whose `index.html` lacks the meta
  tag still runs under it. A test keeps the meta tag equal to `src/shared/csp.ts`.
- **DevTools:** only in development (`npm run dev`, an unpacked `npx electron .`); in
  the installed program neither the menu nor Ctrl+Shift+I / F12 opens them.
  Spellcheck is unchanged.
- **The exe itself** (Electron fuses, `electron-builder.yml`): it cannot be started as
  plain Node (`ELECTRON_RUN_AS_NODE`), ignores `NODE_OPTIONS` and `--inspect`, loads its
  code only from `app.asar` and checks `app.asar` against the hash written into the
  exe (a changed `app.asar` stops the start: "ASAR Integrity Violation").

## Dev-only

The **UI gallery** (`features/gallery/`) is registered with `devOnly: true`: visible
in `npm run dev` and the browser preview, hidden in the packaged app. The browser
preview also shows a "Demo data" badge next to the title.
