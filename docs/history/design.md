# Design system and app shell - decision log

Why things are the way they are. Newest first within a date.

## 2026-11-30 - Dark theme: lighter holiday grey, hatched holidays

- The owner found holidays and weekends barely visible in the dark theme and office days
  "black on black". Measured: holiday square vs card and vs office day 1.30 (light 1.26,
  but white vs grey reads well there); the office square is the card colour, only its
  edge (1.81) shows it.
- Sketch round `docs/design/dark-mode/index.html` (variants A-E). Chosen **E** = B plus
  hatched holidays:
  - Dark: holiday grey lighter than the card (`--color-holiday-mark` #2a3138 -> #373f48,
    `-border` -> #56616c, Timesheet `-bg` #1e242a -> #252c33): 1.61 to card and office day.
  - Dark: an office square's edge `--color-kind-worked-edge` #4a545e (2.22 to the card)
    instead of `--color-border-strong`, so every office day reads as a box. The office
    square stays the card colour ("like the input cells").
  - Dark: old "other absence" becomes a dark fill with a light edge (#22282e / #8b97a3);
    as a grey fill (#454e57) it would look like the new holiday grey.
  - Both themes: a public holiday's year square is hatched - lines `--color-holiday-hatch`
    (#a3aeb9 / #6b7682) on the card, no fill - the owner wanted holidays apart from
    weekends. Its day number uses the full text colour (muted text on lines was 4.0).
  - The lines are a 4 x 4 px SVG tile of whole pixels (`--color-holiday-hatch-tile`),
    not a `repeating-linear-gradient`: the owner saw lines of different thickness on a
    100 % screen - a 1 px diagonal gradient is smoothed and never lands on whole pixels.
    For the same reason the weekday label column of the year grid has a fixed 22 px
    (was `auto` = its text width, e.g. 18.85 px, which put every square between two
    pixels).
    The legend gains a "No working day" grey swatch when the squares show one.
- Deliberate exception to "holidays and weekends the same grey everywhere": the
  Timesheet's holiday column stays plain grey, because diagonal lines there already mean
  "day of the neighbouring month".
- Rejected: A (office raised, holiday sunken: business trip and sick lost their lightness
  distance to the office square), C (holidays and weekends hatched, office unchanged), D
  (every dark surface one step lighter: a rework of the whole dark theme).

## 2026-11-30 - Sidebar theme button flips light <-> dark

- The button cycled the preference System -> Light -> Dark. On a dark Windows,
  "System" looks like Dark, so one click changed only the icon and the owner needed
  three clicks to get back to Light. Now the button works from what is shown
  (`resolveTheme`) and sets the opposite, so every click is visible.
- "Follow Windows" is a set-once choice, not something to click past every day, so it
  lives only in Settings > Appearance. A click on the button ends it.
- The icon shows the theme on screen now (sun / moon), not the one a click gives: it
  matches the tooltip ("Theme: Dark (click for Light)") and the owner's habit of
  reading the icon as the current state. The monitor icon is gone; the tooltip says
  "follows Windows" instead.

## 2026-11-14 - Refusal note, profile note, context-menu focus

- `useRefusal` (ui/Input): the commit inputs can say why they refused a value
  ("Not saved. <reason>") in a floating note below the field (no layout shift, role
  alert). Opt-in per field (`explainRefusal`, `refusedReason`).
- `ProfileGapNote` (common): one quiet line when profile fields used in SAP are empty,
  optionally with "Open profile". Quiet on purpose: an incomplete profile is not an
  error, booking stays possible.
- `useContextMenu` gives the focus back to the element focused when the menu opened
  (the Timesheet's provider uses it too). `SegmentedControl` accepts `id` and
  `aria-describedby`, so a `Field` hint is linked to it.

## 2026-11-13 - Design system and shell (work package 3)

- **Own layer stack instead of native `<dialog>`.** Native modal dialogs live in the
  browser's top layer, so a picker popover opened from inside a dialog would render
  *behind* it. All floating layers (popover, menu, combobox, modal, modal drawer)
  register in `ui/internal/layerStack.ts`; only the top layer reacts to Escape and to
  outside clicks. Elements carry `data-layer` so the modal focus trap lets focus move
  into a popover opened from the modal.
- **Modals do not close on backdrop click.** Data-entry dialogs would lose typed input
  on a stray click. Escape and the close button close them.
- **Non-modal drawer by default.** Editing project details while still seeing the list
  is the common case; Escape closes it only while focus is inside it.
- **Popovers are transparent (not `visibility: hidden`) until measured.** Hidden
  elements cannot receive focus, which broke focusing the search field of a picker.
- **Popover height limit depends only on the anchor and the window**, never on the
  content (`maxHeight` from `computePosition`). If it depended on the measured size,
  applying it would change the size and could oscillate. When neither side fits, the
  side with more room is used and the list scrolls, so the popover never covers its
  own trigger.
- **HoursInput/ClockInput revert invalid text on blur** instead of keeping it: the
  field must always show the stored value when not being edited, and an invalid draft
  cannot be stored. Invalid text is marked red while typing.
- **Undo shortcut vs. text fields:** Ctrl+Z goes to the app's undo unless the focused
  text field has a pending edit (then the browser's text undo runs first). Commit
  inputs report this with `data-pending`; other fields compare with the value they had
  on focus. This needs no cooperation from feature code.
- **`ComboboxPanel` takes `getGroups(query)`** and recomputes on every render instead
  of memoising: callers pass inline functions, and memoising on them reset the keyboard
  highlight on every render. Project lists are small, so this is cheap.
- **Theme is resolved in JS** (`data-theme` is always `light` or `dark`) so tokens.css
  needs only one dark block. The preference is cached in localStorage because settings
  arrive after the first paint.
- **"Demo data" badge sits in the top bar**, not the sidebar: it stays visible when
  the sidebar is collapsed and does not crowd the app name.
- **`TopBarActions` lives in `common/`**, not `app/`: features may not import `app/`
  (it imports the features). `navStore.ts` is the single allowed exception because
  views need `goTo` and it imports nothing from features.
- **Text colours and contrast (checked with the WCAG formula):** muted and subtle text
  stay at or above 4.5:1 on surface and background in both themes, as do all semantic
  fg/bg pairs. The dark accent is a lighter teal with dark text on it (white on a mid
  teal fails AA). Solid badges use white text in light and dark text in dark theme;
  solid warning (amber) always uses dark text (`--color-warning-contrast`), because
  white on amber is below 3:1.
- **Real minus sign in `HoursValue`** (U+2212): the same width as digits in most
  fonts, so negative balances line up in columns.

## 2026-11-14 - Stable scrollbar gutter

The app shell's content area has `scrollbar-gutter: stable`: expanding something that
makes the page scroll no longer moves everything 10 px sideways (report finding 22).
Cost: pages that do not scroll keep a 10 px empty strip on the right. Checked on
Timesheet, Booking, Insights and Import at 1024 / 1280 / 1920.

## 2026-11-14 - Editable looks like a field, read-only looks like text

From the owner's Timesheet feedback: the grey "Whole week" column looked as if one
could not type there, and its field only appeared on hover. Rule now (DESIGN.md
principles): every cell the user can type into shows as a field at rest (field
background, quiet border); hover and focus are clearly stronger. Read-only values -
sums, rests, cells of another month - are plain text, never fields; a column of sums
gets a clear divider and may carry a subtle read-only tint (`--color-surface-muted`).
Grey tints are no longer used to group input columns. Figures that sit on one line
carry their own small label instead of a column header far away. No token or shared
component changed; the hour-cell look lives in the timesheet (`HoursCell.module.css`).

## 2026-11-14 - Tables: hairline grid, white input block, read-only tint (replaces "editable looks like a field")

The owner rejected the field look per cell in the timesheet ("a frame around every
single cell looks simply wrong"; he preferred the earlier Excel-like table) but kept
his rule "where I can type, it is white". New rule (DESIGN.md principles): in tables,
editable cells are plain surface cells on a hairline grid with no border at rest
(hover: field border, focus: focus ring); read-only values sit on a new token
`--color-surface-readonly` (surface mixed with the sunken tone: 50 % in light, 75 % in
dark, where the surfaces are close together), so the editable cells form one clearly
bounded white block. Input columns are never tinted; a sum column next to inputs gets
a divider in the input border colour. Outside tables single inputs keep the normal
field look.

Also: `SegmentedControl` gets `width: fit-content` - in a flex column its grey track was
stretched wider than its options (the owner noticed it in the day panel); no other use
changes, since a stretched track was never wanted. `Modal` footers wrap, so a confirm
button with a long label ("Zeiten und Projektstunden löschen und Urlaub eintragen")
never pushes "Cancel" out of the dialog. New principle: ask before one choice silently
changes what the user entered (a whole-day absence on a day with clock times).

## 2026-11-14 - Back and forward between screens, "Back to ..." links, top-bar slot as container

- **History rule:** an entry only when the screen changes (sidebar, Ctrl+1..6, a link
  to another screen). Moves inside a screen (periods, PageUp/PageDown, months,
  Settings sections, the Timesheet's own date links) replace nothing and add nothing;
  the entry stores how the screen was left (`useNavSnapshot`). Reason: one Back per
  PageDown press would make Back useless for "where did I come from", which is what
  the owner wants it for. Settings sections were counted as "inside a screen" too:
  they are tabs of one page.
- **Mouse buttons:** handled in the page (`mouseup` button 3/4, which also covers the
  browser preview and cancels the browser's own Back there) and, for the desktop app,
  from the window's `app-command` (Windows sends the side buttons and keyboard browser
  keys that way). Because one press may arrive both ways, a second request in the same
  direction from the other source within 400 ms is ignored. The `app-command` path
  could not be tested in the browser preview.
- **Alt+Left / Alt+Right** are ignored while the focus is in a text field, select or
  editable text (word-wise cursor movement and select pickers stay untouched) and
  while a modal is open.
- **"Back to ..." link** only in the Timesheet (the screen other screens link into),
  in its top-bar slot: always visible, no layout shift of the grid. Origins: Booking,
  the SAP check ("Zurück zum SAP-Abgleich") and Insights' uncredited days - the general
  mechanism (`params.from`) made the last two free. It drops when the user leaves via
  the sidebar; inside the Timesheet it stays.
- **Top-bar slot is a size container** (`topbar-slot`). At 1024 px the Projects
  controls (440 px) did not fit next to the status chips and New project ran into the
  Flextime chip. A media query cannot know how wide the chips are (they grow with the
  numbers, and the preview adds the "Demo data" badge), so New project shows only its
  icon when the slot itself is narrower than its controls. The search may also shrink
  to 6rem.

## 2026-11-14 - No native title bar: the top bar is the title bar

- **Native controls via `titleBarOverlay`,** not drawn buttons: Windows keeps Aero
  snap, the snap layouts flyout on hovering maximise and double-click-to-maximise.
  Checked in a sandbox window with `WM_NCHITTEST`: the buttons answer as the real
  minimise / maximise / close (8 / 9 / 20), title and empty bar as caption (2),
  controls in the bar as client (1).
- **Colours from the renderer:** `applyTheme` already runs for every theme change
  (incl. Windows switching in "System"), so it reads `--color-surface` / `--color-text`
  after switching and sends them over IPC. Doing it from `nativeTheme` in main would
  cover only "System" and duplicate the token values; main keeps one light/dark pair
  only for the first frame. Overlay height 51 px so the bar's hairline stays visible.
- **Room for the buttons from `env(titlebar-area-*)`** instead of a fixed width: it is
  exact for any DPI / button width, and in the browser preview the variables are
  undefined, so the fallback leaves no gap.
- **1024 px:** the buttons take ~137 px, so Booking, Insights and Projects ran into the
  Flextime chip. Instead of changing each screen, the bar itself gets tighter below
  1150 px (gaps, left padding, chip padding; the gap between title / slot / chips is
  12 px everywhere now) and the Projects search narrows in a slot under 360 px.
  Measured in DE and EN, incl. the Timesheet's "Zurück zur SAP-Buchung".
- **Layers over the drag area:** `-webkit-app-region` ignores stacking, so every layer
  portalled to `<body>` is `no-drag`; drawers start below the title strip and dialogs
  keep clear of it, so their close buttons are never under the window buttons.
- **Sandbox switch** (`TIMELEDGER_SANDBOX`, dev only): the owner's development
  instance holds the single-instance lock and `.dev-data`; testing the real window
  needs a separate userData and data folder.

## 2026-11-23 - Window buttons: hover visible in Light when Windows is Dark

- **Cause:** Electron 45 (`shell/browser/ui/views/win_caption_button.cc`) tints a
  hovered minimise / maximise with black or white at ~13 % (0x1A x 1.3). Black or
  white comes from Chromium's colour provider (`kColorCaptionButtonForegroundActive`,
  from the frame colour, which follows `nativeTheme`), not from `color` /
  `symbolColor`. Windows was Dark, the app Light: white tint on the white bar, so no
  visible hover. Close is a fixed red, so it always showed. Reproduced in a sandbox
  window (screen captures with the cursor on each button): Light invisible, Dark fine.
- **Fix inside the native overlay:** the renderer sends the theme preference with the
  colours and main sets `nativeTheme.themeSource` to it. Drawn buttons were not needed
  (they would lose the snap layouts flyout). The preference, not the resolved theme,
  so "System" keeps following Windows. Side effect, wanted: tooltips and native menus
  match the app's theme.

## 2026-11-17 - App icon: "clock becomes list" with an L (A9)

- **Chosen by the owner** from five concepts and three rounds of variants
  (`docs/design/icon-concepts/`, `docs/design/icon-a-variants/`, comparison sheet
  `preview.html` there): A3's flowing line (clock arc runs into the top list line,
  white to highlight) with the other two list lines replaced by one L. The clock says
  "Time", the L "Ledger". Rejected on the way: an L made from the clock hands (the
  clock read as letters "CL"), a ledger margin rule (read as "Ct"), and a T joined to
  the L (the closed shape made the clock look like an "a"; the T only showed from
  32 px up).
- **Pixel-tuned small sizes:** the drawing scaled to 16 and 24 px puts its strokes
  on half pixels and blurs. `icon-16.svg` and `icon-24.svg` are the same shape in
  pixel units with every stroke on whole pixels; 32 px uses the 16 px drawing doubled
  (sharper than the large drawing at 32). A sandbox window on a 125 % display asked
  Windows for 20 and 40 px, which a 16/24/32/48 ico does not have (it shrank 24/48 and
  blurred), so there is an `icon-20.svg` too and the ico also holds 20 and 40 px.
- **Rendering with Electron, no new dependency:** `npm run icons` opens a hidden
  window (own temp userData) and draws each SVG on a canvas, so the PNGs match what
  Chromium shows. The ICO is written by a 60-line encoder: 256 px as PNG, smaller
  sizes as 32-bit bitmaps, which every Windows tool reads (NSIS included). The
  generated files are committed, so building the installer needs no extra step.
- **Window icon only in development:** the installed app's window takes the icon
  from its exe; in development the exe is electron.exe, so `window.ts` points at
  `build/icon.ico` directly.
- **Sidebar:** the "TL" letter tile is replaced by the icon (24 px drawing, 1 px
  margin so its centre still lines up with the nav icons when collapsed). It is the
  same teal as the accent, so the strip stays calm in light and dark.
- **Browser preview tab icon** is set from code (`app/favicon.ts`): a link in
  `index.html` cannot reach `build/` from the dev server's root.

## 2026-11-25 - Content frame for large screens; Timesheet column maxima

- **Why a frame:** the owner works maximised on 2560 x 1440 at 100 %. Every screen
  stretched over ~2300 px: the Timesheet's project names sat far left and the
  numbers far right with a ~1000 px empty label column between them, the Flextime /
  Vacation chips sat far from the title, Insights stretched its charts, and Projects /
  Import were narrow left-aligned blocks - so width and left edge jumped between
  screens. One frame for every screen fixes all of it at once instead of tuning each
  screen.
- **1760 px of content** (`--content-max-w`): on 2560 px (212 px sidebar) that leaves
  ~290 px on each side, a calm margin; the week grid gets enough width for a 400 px
  label column and ~160 px days. 1920 px windows (1650 px of content) stay below it,
  so the frame changes nothing up to there.
- **Narrower screens stay left-aligned in the frame,** not centred on their own:
  then every screen starts at the same left edge, so switching screens does not make
  content jump. The sidebar stays at the window edge (it is the window's chrome).
- **The top bar follows the frame** (title at the content's left edge, chips at its
  right edge) while its background and hairline stay full width, like the Timesheet's
  year strip. The chips' right padding ramps smoothly into the frame edge so nothing
  jumps while resizing; the window buttons always keep their room.
- **How it is computed:** one formula on the children of `.main` (a size container,
  `100cqi`), registered as a length with `@property`, so views inherit a pixel value
  and can use it (Timesheet: full-width strip, day-panel clearance). Percent padding
  was the simpler alternative but resolves against a different box at every level
  and could not tell the Timesheet the frame's margin.
- **Timesheet columns:** the label column used to take everything left over; now it
  stops at 400 px (a long project name and its receiver) and the days take the rest.
  The days have no hard maximum any more: the frame bounds them (~160 px with weekends
  hidden, ~190 px with the day panel open and the month panel below). Before the label
  grows past 196 px the days now stop at 120 px instead of 128 px: with weekends shown
  at 2560 px the label column then still gets its 400 px (with 128 px it got 338 px
  and long names were cut). The order in which narrow windows shrink is unchanged, as
  are all widths at 1440 and 1280 px (maximised).
  The month panel grows from 272 to 304 px on a wide frame, so it keeps its share.
- **Day panel on a wide window:** the screen only gives up what the panel covers
  beyond the frame's right margin, so its left edge stays put.

## 2026-11-26 - Every screen keeps its place until the app is restarted

The owner switches between Import and the Timesheet a lot (import January, look why
the import shows an error, go back) and the Timesheet always jumped back to today's
month. Rule now: opening a screen **without params** (sidebar, Ctrl+1..7, a plain
`goTo(view)`) brings it back as it was last left in this session; a `goTo` **with
params** is a link that asks for a specific place and gets exactly that. Decisions:

- **One mechanism, in navStore:** the snapshot a view already registered for Back /
  Forward (`useNavSnapshot`) is also remembered per screen whenever the screen is left
  (`app/screenMemory.ts`) and handed to the screen when it is opened without params.
  No view needed a second way to describe itself; the Timesheet already read its
  month from `params.restore`. Most screens (Insights, Projects, Import, Check,
  Settings, Booking) already kept their choices in session stores.
- **Scroll position for every screen in the shell:** the content area (`<main>`)
  stays mounted across screens, so before this a screen opened at whatever position
  the previous one had left (clamped). navStore reads the position when a screen is
  left (synchronously in `goTo`, before React swaps the view - a cleanup effect would
  run after the old content is gone) and sets `arrival.scrollTop`; AppShell applies it
  before paint (`useContentScroll.ts`, one retry a frame later for content that is
  measured late). A link starts at the top. Booking keeps its own per-entry scroll
  restore (`ownScroll: true`), which is more exact for Back / Forward.
- **Timesheet day panel stays open** while other screens are visited (it used to close
  when the screen was left). A waiting "delete times?" question in it is dropped on
  leaving, and its focus request too. A link that asks for a day closes the panel:
  it would otherwise show some unrelated day next to the requested month (before, a
  link never arrived with a panel). When the screen comes back with the panel open,
  the "keep the panel's day in view" step only scrolls sideways, so the page keeps its
  vertical position.
- **Not kept:** small local disclosures inside a screen (e.g. "show the lines that
  stay the same" in an import preview, a half-typed text in a paste field before it
  was read) - they live in component state and start closed / empty again. The
  previews and results themselves are in stores and stay.
- **In memory only:** nothing is written to disk or localStorage; an app start (a page
  load) begins every screen at its start position. Things already remembered across
  starts (collapsed sidebar, collapsed month panel) stay as they were.

## 2026-11-26 - Kinds of a day: the colour says which account pays

From the sketch `docs/design/kind-colours-and-insights/` (Part 1); the owner chose the
recommendation for every question (1A-5A).

- **One idea instead of single colours:** blue = vacation account (the existing info
  blue, like the "Urlaub" chip in the top bar), violet = flextime account (flextime off
  and short-time work, the existing flextime violet), a new **rosé** = health, no
  account (sick, doctor's visit), neutral grey = old "other absence". Kinds of work
  (home office, business trip, passive travel, training) stay quiet grey: they change
  nothing about the hours, own colours would only make the head busy (1B rejected).
  Rosé leans to violet and is always a light fill with dark text; the over-assignment
  red is always a full red fill with white text, so the two are not confused (warm
  grey 2B rejected).
- **Tokens `--color-kind-<tone>-{bg,border,fg,mark,dot}`:** vacation and flextime are
  aliases of the info / flextime tokens (they stay in step); health and other have
  their own values, light and dark, copied from the sketch. `mark` (small fills) is
  for the year calendar of the next Insights package; not used yet.
- **A whole day off tints its column** (3A) like a holiday, in its kind's colour, and
  names the kind where the hours would be; a whole day of training keeps its hours
  (it is work). A tinted day on a **weekend or public holiday** keeps the holiday grey
  (no account pays such a day; the kind still shows as its name or badge). **Today's**
  tint wins over the kind's tint (as it does over the holiday grey); the name stays in
  the kind's colour. In a **split week** the other month's fine lines lie over the
  kind's tint (the tint sets only the background colour).
- **Collapsed weeks:** a week that is all off shows a band in the colour of its most
  frequent kind where the project bar is, with all names and the number of days
  ("Urlaub · 5 Tage"; 4A) - for every kind (the sketch states this rule for mixed
  weeks), in the holiday grey when the week is only holidays; its Worked figure is a
  quiet dash. A week with single whole vacation days keeps its bar and adds a small
  blue badge "2 Tage Urlaub" (5A) - only for vacation, as in the sketch; also for
  planned vacation in a future week without times.
- **Year strip:** no new mark (one sign per month stays: booked or open).
- **Shared bits:** `Menu` items take a `dot` (a CSS colour) in the icon place;
  `SegmentedControl` takes a `selectedClassName` for a selected segment with a colour
  of its own. The timesheet sets the kind's colours as local variables
  (`week/kindTone.module.css`: `--kind-bg/-border/-fg/-dot`), read by the badges, the
  tinted column, the band, the day panel's answer and the dots.

## 2026-11-26 - The app's own drop-down instead of the browser's select

- **Why:** the owner found the native `<select>` out of place (Windows draws its list
  in its own style, light even in the dark theme). All 13 drop-downs used the one
  `Select` component, so it was replaced in place (`ui/Select/`); the call sites kept
  their props. There was no raw `<select>` or `<datalist>` elsewhere. Native date
  fields (`DateInput`) keep the browser's calendar for now - not a drop-down of
  choices, and a calendar of our own is a separate job.
- **A button with `role="combobox"`**, the list in a `Popover` (portal, layer stack:
  no clipping by the day panel or modals, Escape closes only the list). The focus
  never leaves the button (`aria-activedescendant`), so focus traps, `Field`'s
  `<label for>` and Tab order work as before; the list's name is taken from the
  field's label when there is no `aria-label`.
- **Keys like a Windows select** (what the owner is used to): closed, Up / Down /
  Home / End / PageUp / PageDown and letters change the value at once (each step
  saves, as before); Space, Enter, Alt+Down / Alt+Up or F4 open. Open, the arrows
  move without wrapping, letters jump (type-ahead: one letter cycles, a word typed
  quickly finds its option; Space belongs to the word while one is being typed),
  Enter / Space / Alt+Up pick, Escape closes without change, Tab closes without
  change and moves on. The ARIA pattern's alternative (Down opens) was rejected: it
  would change a habit. PageUp / PageDown in the field no longer switch the
  timesheet's month, Alt+Left / Right do not navigate (like in text fields).
- **Look:** the field is the inputs' `.control` (height, border, radius, focus ring,
  invalid, disabled) with a chevron that turns when open; the list is at least as
  wide as the field and up to 360 px for long names ("Passive Reisezeit" in the
  narrow kind field), scrolls after 320 px, flips up near the bottom, hover /
  keyboard highlight in `--color-hover`, a check mark (accent) on the chosen option,
  `separatorBefore` as a hairline across the list.
- **Colour dots** (`dot` on an option, like `Menu`): the kinds of time away in the
  day panel (their `--color-kind-*-dot`; kinds of work get none, as everywhere), the
  categories in the project dialog, the project-list import and the Insights filter
  (the category colour). The chosen option's dot also shows in the field.

## 2026-11-27 - One colour per kind, places of work

- **Why:** the owner found the colour convention mixed up. Short-time work
  (Kurzarbeit) and flextime off (Zeitausgleich) were the same violet, so 2020 (a year
  with both) could not be read; holidays were a grey column in the Timesheet but a
  white square with an edge in Insights, and worked days the other way round; home
  office and business trips did not show in "The year in days" at all (only as counts).
- **Agreed in the sketch chat (variant J, `docs/design/colours-round2/SPEC.md`):**
  short-time work gets its own olive; worked days are white and holidays / weekends
  the holiday grey everywhere; home office is a breath of green (barely-there fill,
  only an info), a business trip a clear apricot (you are away); training stays grey.
  A label has the colour of a whole day of its kind; a day with both home office and a
  business trip shows the trip (the hover text names both). Home office and trips
  never tint a Timesheet column, only absences do.
- **Colour blindness:** with the old marks vacation and flextime squares were nearly
  identical for deuteranopia (ΔE 2.4, Machado 2009 full severity); the flextime,
  health and other marks (and the dark vacation mark) were retuned so they also
  differ in lightness (ΔE > 20).
- **Dark olive a step darker:** in the real app the sketch's dark short-time square
  (`#7d7830`) was the brightest of the dark marks and jumped out next to vacation and
  flextime; it is `#6e6a2a` now (still clearly olive, text on it still readable).
- **No dots for places of work in menus and selects:** their pale dot tokens are
  square edges; the day panel's kind select and the day menu keep work kinds without
  dot, as before - the colour of home office and trips is on their badge.
- **Legend counts squares:** "Home office" in the legend counts home-office squares
  (a day with a trip counts as a trip), its tooltip says so; the model's "home-office
  days" (every day with home office) stays as it was. Sick and doctor's visit share
  one legend entry (same colour), the tooltip has both counts.
- **Rejected:** hatching (means "absent / elsewhere" in Outlook and "other month" in
  the Timesheet); dots and corners (look like "something to check"); frames and
  bars (make home office look more important than office days); symbols (too busy).

## 2026-11-30 - Vacation green, home office blue

- **Swapped on the owner's wish, for what the colours mean:** green feels like "free,
  recovery, nature" - a day off; blue feels calm and focused - home office is a working
  day, only elsewhere. Vacation was the info blue, home office "a breath of green".
- **Vacation is strong:** a fresh leaf green (light mark `#8ccb6b`, dark `#3f7a33`), so
  a day off stands out. Its hue sits between the short-time olive and the success
  green / teal accent, and differs from the olive in lightness too.
- **Home office is quieter than before:** a pale blue (light dot `#d3e2f3`, dark
  `#26384d`), only a hint, as the owner asked.
- **Vacation has its own tone now** (`vacation` in Badge / StatTile / the top-bar chip)
  instead of borrowing `info`; `info` stays blue for hints and notes.

## 2026-11-30 - Colour marks for the places of work in the kind select

- **Reverses "No dots for places of work in menus and selects" (2026-11-27)** for the
  day panel's kind select, on the owner's wish: with dots only for the absences the
  list looked unfinished. Office, Home office and Business trip get a mark too.
- **Fill plus edge, like the legend swatches of "The year in days":** their dot
  tokens are pale on purpose (square edges), so a plain dot would vanish on the
  popover. Office white with the worked edge, home office the pale blue fill with its
  edge, business trip the apricot mark with its dot colour as edge. The home-office
  edge is a token now (`--color-kind-homeoffice-edge`, the colour-mix the year squares
  used), so square and mark stay the same in both themes. The marks stay round, like
  the absence dots in the same list.
- **The day menu keeps dots for absences only:** it was not part of the wish; the
  `Menu` has no edge for a dot yet.

## 2026-12-02 - Polish pass (round AA2)

A careful pass over every screen at 1920 / 1440 / 1280 / 1024 px, light and dark,
German and English. Fixes went into shared components and tokens where possible.

- **Buttons and badges keep the full line height** (`--leading-normal`, was 1). The
  height is fixed and the label centred either way, so nothing moves - but a label cut
  with "..." inside (the Projects category filter showing "Angebote") lost the
  descender of its "g". Now no button can clip g, p, y, j.
- **Timesheet label column: names before roomy days.** At 1440 px with the month panel
  beside the weeks, every day had 98 px while "Simulation Framework" was cut after 8
  letters. The days now stop growing at 88 px (`--ts-day-full`, was 120) and the label
  column keeps 270 px before it gives up room (`--ts-label-min`, was 196). Week and
  month card share the columns, so both changed alike. Kept the receiver right of the
  name and never cut (owner, 2026-11-26) and the tooltip with name and receiver.
- **The month card keeps its week dates in German:** at 86 px "KW 47 16.–20." (69.75 px)
  fits; the hide threshold is 70 px for German and stays 74 px for the longer English
  "Week 47 16–20" (`:lang(en)`).
- **Narrow day heads:** the parts that do not fit wrap onto a clipped second line; it
  started 2 px too high, so the tops of a rule mark or the weekday peeked out under
  "30. Nov" at 1024 px. A row gap now pushes it fully out of view.
- **One label style, one hint style.** A field's label looks like `Field`'s label (text
  colour, base size, medium) also where a section builds its own stack of several
  controls (Settings: Zeitregeln, Urlaub, Gleitzeit, SAP-Buchungsformat; the SAP-Buchung
  text field); hints below are muted `--text-sm`. Before, "Pause gilt ab" (a `Field`)
  stood bigger and darker than its neighbours "Pausenfenster" and "Zählt ab". Small
  captions above the single inputs of a row (weekday names) stay subtle `--text-sm`.
- **Dialogs use the base text size** (13 px; the body was 14 px), so a `Field` in a
  dialog looks exactly like the same field in Settings.
- **Menus reserve the icon column only when an entry has an icon or a dot**, like the
  tick column; a menu of plain words (the week's ⋯ menu) no longer starts its text after
  an empty gutter.
- **Small cuts:** the overtime panel of "Verlauf" cut its lowest axis label "0" in half
  (6 px room below the bars now); the Projects receiver column did not count the quiet
  "bis 10/2026 AG100150.010" line and cut it by 3 px.

## 2026-12-02 - Consistency round (AA3)

The seven suggestions of the polish pass, on the owner's wish before the release.

- **Current choice in a menu = the tick column.** The day menu, the language menu and
  a segmented control's "More" typed "✓" after the label. `Menu` has a display-only
  `selected` now (same tick column as `checked`, `menuitemradio`, but the menu closes
  on click as before), so no behaviour changed.
- **SAP-Buchung headers break only between words** or after a long part of a
  hyphenated word ("Empfänger-" / "PSP-Element"), never in "SL-ST-Art" (`HeadLabel`).
  The break point is a zero-width space: Chrome breaks at `<wbr>` even under
  `white-space: nowrap`, so the wide card's headers wrapped. At 1024 px the table still
  fits exactly (receiver cells at the 12 px code size, Name / Text minimum 7.5 rem).
- **Receiver codes in one font: Cascadia Mono** (`.code` in base.css). It tells 0 from
  O ("OF300100.001"), keeps dots and digits apart, and most code places used it
  already (Projects list, dialogs, import tables); the Timesheet labels, SAP-Buchung,
  Insights, the project picker and tooltips now too. `font-size-adjust: 0.5` gives it
  the x-height of Segoe UI, so a code looks as big as the words beside it. Raw pasted
  text (import text fields, the copy preview) stays mono as before; codes inside a
  sentence stay in the text font.
- **One grey for hints and quiet notes:** `--color-text-hint` (= muted, AA on surface
  and background); 17 hint styles that were muted or subtle use it.
- **Narrow day columns: icons instead of cut names.** "Homeoffice" was "Homeof…" in
  66 px days at 1280 px. Badges and a whole day off's name switch to the kind's icon
  when the column is narrower than the name needs - CSS only, by groups of name length
  with measured widths (longest German and English name of each group), so no
  measuring per cell. The days may now shrink to 60 px (`--ts-day-comfort`, was 68)
  before the label column gives up room: at 1280 px with the month panel the label
  column is 270 px and every demo name fits.
- **Import and Prüfen entries are one card** (`EntryCard`): GFOS was a centred box with a
  dashed frame, the others icon-left (two copies of the CSS). Notes in the cards use
  one style (`entry.note`); "paste instead" is a quiet medium button everywhere.
- **Merge dialog:** "Was bleibt" and "Ergebnis" are section titles (`--text-md`
  semibold), above the 13 px field labels.
