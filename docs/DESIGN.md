# Design system

Read this before building or changing a screen. Code: `src/renderer/ui/` (generic
components, tokens) and `src/renderer/common/` (components that know hours and
projects). Live catalogue: the **UI gallery** view (sidebar, only in `npm run dev`
and `npm run dev:web`). Decisions: `docs/history/design.md`.

## Principles

- **A well-made ledger, not a dashboard.** Calm neutral surfaces, hairline borders,
  numbers are the heroes. No decoration that does not carry information.
- **Dense desktop feel.** Base text 13 px, controls 26/30 px high, 4 px grid, small
  radii (4-8 px). Design for 1440 x 900; 1100 x 700 must still work (min 1024 x 640).
- **Big screens get a frame, not stretched content.** The owner works maximised on
  2560 x 1440. Beyond 1760 px of content (`--content-max-w`) every screen - the top
  bar's title, controls and chips included - stays in that frame, centred beside
  the sidebar; narrower content stays left-aligned in it, so the left edge is the
  same on every screen (`docs/features/app-shell.md` > Content frame). Inside the
  frame, columns get sensible maxima (a label column is not a gap filler).
- **Numbers:** always tabular digits, right-aligned in tables, shown via `HoursValue`
  (never format `Hc` by hand in a component; other numbers and dates via
  `useFormat()`). Values must not shift layout when they change.
- **Two languages.** Every text comes from the dictionaries (`useT()`, see
  `docs/features/languages.md`); German words are often longer - give labels room or
  let them wrap, and check German at 1100 x 700.
- **One accent** (deep teal "ledger ink") only for the primary action, selection and
  focus. One `primary` button per area.
- **Colour has fixed meaning** (table below). Never use a semantic colour just for
  decoration, and never put meaning in colour alone - add text or an icon.
- **Keyboard first:** everything reachable with Tab, arrows inside groups, visible
  focus ring, Escape closes the top-most layer. Every clickable thing has a hover state.
- **Motion** 120-180 ms, only for feedback (fades, slide-ins). Respects
  `prefers-reduced-motion` (durations become 0).
- **Light and dark are equal.** Check every change in both (gallery has a switch).
- **One prominent number per unit.** A day, a week, a month each has one number that
  stands out (a day: its worked hours). Everything else (targets, flextime effects,
  clock times) goes into tooltips or secondary text.
- **A remainder is not a warning.** Hours not on a project stay on the own cost
  center; show them in muted neutral styling. Only real errors (over-assigned,
  broken clock times, changed after booking) get a semantic tone.
- **A delta is not an alarm.** Overtime (a signed change such as "+0.7") is shown in
  the success text colour when positive and the danger text colour when negative,
  normal weight; zero stays neutral.
- **Figures name themselves.** Several figures on one line sit in fixed-width
  columns (so they line up from line to line) and each carries its own small muted
  label ("Worked 40.45 h", "Overtime +1.95", "70% on projects"; timesheet week
  lines) instead of a column header far away. Where room is short, labels drop in a
  sensible order; numbers never do.
- **In tables: white means "type here", no boxes per cell.** Editable cells are
  plain surface cells (white in the light theme) on a thin hairline grid - like a
  calm spreadsheet, never a frame around each cell; at rest an editable cell shows
  no border, hover shows the field border and focus the focus ring. Read-only values
  (sums, rests, computed figures, header figures, cells that cannot be edited) sit
  on the read-only tint `--color-surface-readonly`, so the editable cells form one
  clearly bounded white block. An input column is never tinted; a column of sums
  next to input columns gets a clear divider (input border colour). Timesheet:
  project rows x days and "Whole week" are the white block; the header figures,
  "Total" and the rest row are tinted. Days of a neighbouring month shown in a split
  week stay editable; fine diagonal lines (`--color-other-month-hatch`) and muted text
  say "counts in its own month", which is not the read-only meaning. Outside tables, single
  inputs keep the normal field look (border at rest).
- **Over-assignment is the one alarm.** More hours on projects than worked must never
  be booked. It is the only thing shown as a **filled danger badge** (light text on
  `--color-danger-solid`, medium weight, alert icon, "0.5 over", tooltip "More hours
  assigned than worked"; `OverBadge` in the timesheet). Nothing else uses the filled
  danger style, so a negative overtime (red text) and over-assignment (red fill) can
  never be confused.
- **Labels and numbers share a baseline.** A label and the number(s) of its line sit
  on one baseline (grid `align-items: baseline`; across cells of a row with CSS
  subgrid), never just centred - texts of different sizes look misaligned otherwise.
- **Labels and hints look the same everywhere.** A field's label: text colour, base
  size, medium weight (`Field`); its hint below: muted, `--text-sm`. A section that
  builds its own stack of several controls under one label copies exactly this look
  (Settings: `settings.module.css` `.label` / `.muted`); dialogs use the base text size
  too, so a field in a dialog equals the same field on a screen. Only tiny captions over
  the single inputs of a row (weekday names) are subtle `--text-sm`.
- **A name too long for its column turns into its icon.** In the Timesheet's day and
  week heads, a day badge ("Homeoffice") or a whole day off's name ("Zeitausgleich")
  shows the kind's icon in its colour (plus a count: palm "3" for "3 Tage Urlaub")
  when the column is narrower than the name needs (`KindFit`, a container query);
  the tooltip and screen readers keep the name. Week and month card alike.
- **Section titles are never smaller than the labels under them:** a section of a
  dialog uses the section title (h3 / settings group title: `--text-md` semibold).
- **Text is never clipped vertically.** Controls keep the full line height
  (`--leading-normal`; never `line-height: 1` on an element whose text may be cut with
  "..."), so g, p, y, j keep their descenders.
- **Trim needless zeros** where values are read, not compared in long columns:
  "6", "5.2", "8.37", "39.2 h" (`HoursValue trimZeros`, `HoursInput trimZeros`).
  Percentages are whole numbers.
- **Make the best shortcut visible.** Show the key where the action happens (the
  `R` hint next to "Rest 0.8" in an empty hour cell) or put the action on a
  visible button instead of hiding it in a menu.
- **Ask before something silently changes what the user entered.** When one choice
  would make other entries meaningless (a whole-day absence on a day with clock
  times), name what is there and ask; never delete or reinterpret on the way.

## App icon

The icon is design **A9** (chosen 2026-11-17; the drawings that led to it are in
`docs/design/`): a clock ("Time") whose arc runs on into the top list line and turns
from white into the highlight colour, and below it an L ("Ledger"). Colours: tile
`#0e6b60` (soft gradient `#137a6d` to `#0b5d53`, thin light rim), highlight `#7fe0cf`,
white strokes.

| File | What |
| ---- | ---- |
| `build/icon.svg` | The drawing, used for 48 px and larger |
| `build/icon-16.svg` | Redrawn on the 16 px pixel grid (2 px strokes on whole pixels, no rim); also used for 32 px, for the browser preview's tab icon |
| `build/icon-20.svg` | Redrawn on the 20 px pixel grid; also used for 40 px (Windows asks for 20 / 40 px at 125 % display scaling) |
| `build/icon-24.svg` | Redrawn on the 24 px pixel grid (3 px strokes); also the sidebar's app icon |
| `build/icon.ico` | Windows icon with 16, 20, 24, 32, 40, 48, 64, 128, 256 px (generated) |
| `build/icon.png` | 512 px (generated); `build/icons/icon-<size>.png` each ico size (generated) |

Where it is used: the exe, installer and shortcuts (`electron-builder.yml`), the
window and taskbar (`src/main/window.ts`; the installed app takes it from its exe),
the sidebar's top strip and the tab icon of `npm run dev:web`
(`src/renderer/app/favicon.ts`).

**Changing the icon:** edit the SVGs (keep the four in step), then run
`npm run icons`. It renders every size with Electron (no extra package;
`scripts/icons/`) and rewrites `build/icon.ico`, `build/icon.png` and `build/icons/`.
Commit the SVGs and the generated files together. The small drawings are on purpose
not just scaled down: at 16, 20 and 24 px every stroke sits on whole pixels, so the icon
stays sharp in the taskbar and the window corner.

## Tokens (`ui/styles/tokens.css`)

Feature CSS uses only these variables - never raw colours, font sizes or z-indexes.

| Group | Variables |
| ----- | --------- |
| Surfaces | `--color-bg` (behind cards, sidebar), `--color-surface` (cards, inputs), `--color-surface-raised` (floating), `--color-surface-muted` (table header, quiet notes), `--color-surface-sunken` (wells, tracks), `--color-surface-readonly` (read-only cells next to editable ones; a step darker than the surface in both themes), `--color-other-month-hatch` (the fine diagonal lines over a neighbouring month's days in a split week on the Timesheet: editable, counted in their own month), `--color-hover`, `--color-pressed` (overlays for hover/press), `--color-backdrop` |
| Lines | `--color-border` (hairlines), `--color-border-strong` (input borders), `--border-hairline` (shorthand) |
| Text | `--color-text`, `--color-text-muted` (secondary), `--color-text-subtle` (captions, placeholders), `--color-text-hint` (every hint under a field and every quiet note: one grey, an alias of muted), `--color-text-disabled` |
| Accent | `--color-accent` (+ `-hover`, `-pressed`), `--color-accent-contrast` (text on accent), `--color-accent-fg` (accent text/icons), `--color-accent-bg` (selected rows, active nav), `--color-accent-border`, `--color-focus` |
| Semantic | `--color-{warning,danger,success,info,flextime}-{fg,bg,border,solid}`, `--color-holiday-{fg,bg,border,mark,hatch}` (mark = weekend / day-off square, hatch = the colour of a public holiday's lines, `-hatch-tile` = the same lines as a 4 x 4 px tile of whole pixels, so every line is exactly 1 px), `--color-danger-solid-hover`, `--color-danger-contrast`, `--color-warning-contrast` (text on solid fills), `--color-dot-ring` |
| Kinds of a day | `--color-kind-{vacation,flextime,shortTime,health,other,homeoffice,businessTrip}-{bg,border,fg,mark,dot}`, `--color-kind-work-{bg,border,fg}` and `--color-kind-worked-{mark,edge}` (an office day's square): bg = badge and the tint of a whole day off, fg = text on it (AA), mark = square fill (the year calendar), dot = legend and menu dots and the square's edge (pale for home office and business trip: in the kind select they get fill + edge, `--color-kind-homeoffice-edge` = the home-office square's edge); flextime bg / border / fg are aliases of the flextime tokens, vacation has its own values (see "Kinds of a day" below) |
| Type | `--font-sans`, `--font-mono`; sizes `--text-xs` 11, `-sm` 12, `-base` 13, `-md` 14, `-lg` 16, `-xl` 20, `-2xl` 26; `--weight-regular/medium/semibold`; `--leading-tight/normal` |
| Space | `--space-0-5` 2, `-1` 4, `-1-5` 6, `-2` 8, `-3` 12, `-4` 16, `-5` 20, `-6` 24, `-8` 32, `-10` 40, `-12` 48 |
| Sizes | `--control-h-sm` 26, `--control-h-md` 30, `--icon-sm/md/lg`, `--sidebar-w`, `--sidebar-w-collapsed`, `--topbar-h`, `--content-max-w` 1760 (the content frame), `--scrollbar-size` 10 (the thin scrollbars; the content area keeps its room) |
| Shape | `--radius-sm` 4, `-md` 6, `-lg` 8, `-full` |
| Elevation | `--shadow-popover`, `--shadow-modal`, `--shadow-drawer` (floating layers only) |
| Layers | `--z-sticky` < `--z-sidebar` < `--z-drawer` < `--z-modal` < `--z-popover` < `--z-toast` < `--z-tooltip` |
| Motion | `--duration-fast` 120 ms, `--duration-normal` 180 ms, `--ease-standard` |
| Charts | `--color-chart-worked` (hours without a category split), `--color-chart-rest` (the unassigned rest: a plain neutral grey, no frame), `--color-chart-target` (target marker), `--color-chart-balance` (flextime line), `--color-chart-grid`, `--color-chart-axis`, `--color-chart-cursor` |

Global helpers from `base.css`: class `num` (tabular digits), class `code` (a receiver
code - PSP element or cost center - in Cascadia Mono with the x-height of the text
font; the one look of codes everywhere: lists, tables, the Timesheet, dialogs,
tooltips; CSS Modules use `composes: code from global;`), class `sr-only`
(screen-reader-only text), headings `h1`-`h4` pre-styled (h3 = section title, e.g.
in a dialog; h4 = small caps label).

## Colour meanings

| Tone | Means | Typical use |
| ---- | ----- | ----------- |
| `accent` | selected, primary | active nav item, selected row, primary button |
| `warning` (amber) | needs attention | changed after booking in SAP (the week's "Geändert", a cell's amber dot), broken clock times (never for hours not on a project) |
| `danger` (red) | over-assigned, invalid, destructive, negative overtime | filled badge: more assigned than worked (only use of the fill); text: input error, minus overtime; Delete |
| `success` (green) | complete, booked, positive balance | booked in SAP (the week's "✓ Gebucht" - a word with an icon, no box; cells get no mark while they match), +flextime, plus overtime (text colour) |
| `info` (blue) | hints | info banners, rule notes, the statutory-holiday badge (no longer vacation: vacation has its own green, `kind-vacation` and the `vacation` tone) |
| `vacation` / `kind-vacation` (leaf green) | vacation | vacation days and balance: the top-bar chip, the "remaining" tile, the vacation kind's colour (see below) |
| `flextime` (violet) | flextime / time off in lieu | flextime balance; the colour of flextime off (see below) |
| `kind-shortTime` (olive) | short-time work | the short-time work kind only (see below) |
| `kind-homeoffice` (a pale, quiet blue) | home office | the home-office badge and square (quiet, only an info: it is a working day, only elsewhere) |
| `kind-businessTrip` (apricot) | business trip | the business-trip badge and square (clear: you are away; close to warning amber, but warning never fills a day) |
| `holiday` (quiet neutral) | holidays and weekends | the same grey for the Timesheet column (`--color-holiday-bg`), collapsed week band and a weekend's year square (`--color-holiday-mark`); a public holiday's year square is hatched (`--color-holiday-hatch` lines on the card, no fill). In the dark theme the grey is lighter than the cards, so it stands out |
| `neutral` | no special meaning | counts, archived, everything else |

**Kinds of a day** (Timesheet and Insights' "The year in days"; tones in
`features/timesheet/logic/kindTones.ts`, names in `logic/dayKinds.ts` and the
dictionaries `days.<kind>` - German in brackets). The rules:

- **The colour of an absence says which account pays it:** leaf green the vacation account
  (strong, so a day off stands out; yellower than the success green and the teal accent,
  clearly greener than the short-time olive),
  violet the flextime account, olive short-time work (its own colour, no longer the
  flextime violet), rosé "health, no account" (sick and doctor's visit share it), grey
  old "other absence".
- **Absences are strong:** in the year squares a clear fill with a darker edge; in the
  Timesheet a whole day off tints its column.
- **Places of work are quiet, except travel:** an office day is white (as the
  Timesheet's input cells); home office a pale, quiet blue (barely-there fill, no strong
  edge - only an info) - except the year squares of Insights, which fill a home-office
  day with the home-office edge colour so that a day only partly at home (half blue)
  shows the same blue in both themes; a business trip (also passive travel) a clear apricot fill with
  an edge (you are away). Training stays the neutral grey badge.
- **A label (part of a day) has the colour of a whole day of its kind:** the vacation
  badge = the vacation square, the home-office badge = the home-office square, and so on.
- **Holidays and weekends are the holiday grey** (Timesheet column, collapsed week band,
  a weekend's year square). One exception: in the year squares a **public holiday is
  hatched** - fine diagonal lines on the card, no fill - so it differs from a weekend at a
  glance. The Timesheet column of a holiday stays plain grey (lines there mean "day of the
  neighbouring month"). In the dark theme the grey is lighter than the card and an office
  day's square has a stronger edge, so neither is "black on black".
- Home office and business trip never tint a Timesheet column (only absences do); only
  their badge carries the colour. A day with both shows the business trip; the hover
  text names both.

Time away is always a light fill with dark text; project and category colours are
always strong dots and bars, so the two never mix up; the rosé is far from the
over-assignment red (always a full red fill with white text). The same tone everywhere:
day badges (week head, day panel subtitle), the tinted column of a whole day off and its
name, the collapsed week's band and "2 days vacation" badge, the selected answer of
"What was this day?", the dots of the month panel's Absence breakdown and of the day
menu, the year squares, the marks of the day panel's kind select. In that select
every kind has a mark (owner's decision 2026-11-30): time away a dot in its `-dot`
colour, the places of work - whose tokens are pale - a dot with fill and edge, drawn
like the legend swatches of "The year in days": office white with the worked edge
(`--color-kind-worked-mark` / `-edge`), home office pale blue (`-homeoffice-dot` /
`-homeoffice-edge`), business trip apricot (`-businessTrip-mark` / `-dot`)
(`kindMark` in `logic/kindTones.ts`, `Select`'s `dotEdge`). The day menu still shows
dots only for absences. Tokens
`--color-kind-<tone>-*`; the timesheet sets them as local variables per element
(`week/kindTone.module.css`). A plain office day has no badge. Colour blindness: the
absence marks differ in lightness too (vacation vs. flextime ΔE > 20 for deuteranopia).

| Kind | Label | Tone (tokens) |
| ---- | ----- | ---- |
| `office` interval | Office (Büro) | (no badge) |
| `homeoffice` interval | Home office (Homeoffice) | `homeoffice` (a pale, quiet blue) |
| `businessTrip` interval | Business trip (Dienstreise) | `businessTrip` (apricot) |
| `passiveTravel` interval (stored from imports, never offered) | shown as Business trip (Dienstreise) | `businessTrip` |
| `training` interval or whole day | Training (Schulung) - a whole day is work: its hours stay, its column is not tinted | `work` (quiet grey) |
| `vacation` absence or interval | Vacation (Urlaub) | `vacation` (leaf green) |
| `flextime` absence or interval | Flextime off (Zeitausgleich) | `flextime` (violet) |
| `shortTime` whole day | Short-time work (Kurzarbeit) | `shortTime` (olive) |
| `paidAbsence` interval | Doctor's visit (Arztbesuch) | `health` (rosé) |
| `sick` absence or interval | Sick (Krank) | `health` (rosé) |
| `otherPaid` absence (old data only) | Other absence (Sonstige Abwesenheit) | `other` (neutral grey) |

Category colours come from the user's data (`Category.color`): only as small dots
or thin bars (`CategoryDot`), never as backgrounds or text colour.

**Project colours**: every project has one colour, the same on every screen
(Timesheet dots, split bars and month panel, Insights bars, legend, table and
panel, Projects list, pickers). It is the project's **own colour** when the owner
picked one in the project dialog ("Colour": "Like category" by default, or one of
the ten palette colours of `ColourPicker`), otherwise its **category's colour** -
so changing a category's colour recolours its projects without an own colour.
One rule (`projectColor` / `projectColorMap` in `@shared/stats`); screens use
`useProjectColors()` (projectId -> colour) from `@renderer/common`. A project
whose category was deleted and that has no own colour shows
`--color-project-other`; `--color-project-track` is the unassigned rest of a
split bar. Colours are stored hex values like category colours and are rendered
the same way in both themes (mid-tone palette, dots with the `--color-dot-ring`).
Use them like category colours: dots and bars only, never text or backgrounds.
Projects of one category look alike unless the owner picks a colour (chosen on
purpose, see `docs/history/projects.md`, 2026-11-14). Colour carries no meaning
beyond "same project" - always show the name and hours as text too.

## Charts

First used by the Insights screen (`src/renderer/features/insights/charts/`); later
screens follow the same rules - consistency matters more than variety.

- **Library:** `recharts` (no other chart package). Ranked lists (hours by category,
  the hours of the project table) are plain HTML bars (`SplitBar`): names are not cut
  by an SVG and rows can be real buttons. A calendar of days ("The year in days") is
  plain HTML squares in the kind colours (`--color-kind-<tone>-mark` fill with the
  `-dot` edge), never a chart: an office day white with an edge
  (`--color-kind-worked-*`), home office and business trip in their place colours,
  weekends the holiday grey (`--color-holiday-mark`), public holidays hatched
  (`--color-holiday-hatch` lines on the card).
- **Colours** only from tokens, passed as `var(--...)` strings so both themes work
  without re-rendering. Categories use their stored colour through one helper
  (`categoryColor`) everywhere, projects their project colour (`projectChartColor`
  with `useProjectColors`, see "Project colours"); the rest is one neutral grey
  (`--color-chart-rest`, plain grey without a frame, the same in "Verlauf" and "By category"); overtime bars use `--color-success-fg` (plus)
  and `--color-danger-fg` (minus); the flextime balance is a `--color-chart-balance`
  line.
- **Bars start at zero.** No 3D, no gradients, **no pie or donut charts.** Bars are
  capped in width (56 px) so few buckets do not become slabs.
- **Quiet frame:** thin horizontal hairline grid, no vertical grid, muted axis labels
  (`--text-xs`, tabular digits), value axis on round hour steps that include zero,
  values formatted through `useFormat()`. Exception: a balance line (not bars) may
  have an axis without zero when its values lie far from it (`rangeTicks`); when two
  measures of very different size share the columns, they get two stacked panels with
  their own axes rather than one squeezed axis (Insights "Verlauf": hours, overtime and
  flextime balance stacked over the same columns, each panel with its own axis and a
  small label above it).
- **Explanations** of a chart block sit in an ⓘ next to its title (tooltip), not in
  a sentence above the chart, so blocks side by side start at the same height.
- **Never colour alone:** label bars directly where there is room (up to 14 bars), a
  legend names every colour, every chart has a hover tooltip with named values, and a
  visually hidden table with the same numbers for screen readers.
- **Targets** are a short line across the bar (not a second bar).
- **No animation** (`isAnimationActive={false}`): charts never animate on a re-render,
  so `prefers-reduced-motion` needs no special case.
- Keep chart wrappers small and in one place (colours, axes, tooltip, legend, frame).
- **Points next to a line** (Prüfen › Gleitzeit und Urlaub): a value read from
  elsewhere (SAP's month end) is a small outlined circle on the balance line; one that
  differs is a square in the warning tone (`--color-warning-bg` / `-fg`). The legend
  names both (`ChartLegend` kinds `circle` / `square`). A month without data is a gap
  in the line with a short label, never a line drawn through it.

## Components - `@renderer/ui`

| Component | For | Key props | Not for |
| --------- | --- | --------- | ------- |
| `Button` | actions | `variant` primary/secondary/ghost/danger, `size` sm/md, `icon`, `iconEnd`, `loading`, `block` | navigation links in text |
| `IconButton` | toolbar/row actions with only an icon | `icon`, `label` (required, = tooltip + aria), `shortcut`, `variant`, `pressed` | actions users won't recognise from the icon - use Button with text |
| `TextInput` | single-line text | `size`, `invalid`, `numeric`, `icon` | hours/times (use HoursInput/ClockInput) |
| `CommitTextInput` | text that saves immediately (settings, names edited in place): commits on Enter / Tab / blur, Escape reverts, one undo step per edit | `value`, `onCommit(text)`, `validate`, `allowEmpty`, `refusedReason` (refused text: "Not saved. <reason>" below the field), `size`, `invalid` | form fields confirmed by a button (TextInput) |
| `TextArea` | notes | `rows`, `invalid` | |
| `Select` | short fixed lists (months, years, kinds, categories); the app's own drop-down, no native `<select>` anywhere | `value`, `onChange(value)`, `options` (`disabled`, `separatorBefore`: a hairline above the option, `dot`: a CSS colour shown as a dot in the list and the field - kinds of a day, categories; `dotEdge`: the dot's own 1 px inner edge instead of the quiet ring, for a pale dot such as a place of work), `size` sm/md, `invalid`, `placeholder` (value matches no option), `disabled`, `id` / `aria-*` / `title` go to the field. The field looks like the inputs; the open list is a popover at least as wide as the field (wider for long names), scrolls after ~10 options, flips up near the bottom, check mark on the chosen option. Keys like a Windows select: closed, Up / Down / Home / End / PageUp / PageDown and letters change the value at once; Space, Enter, Alt+Down or F4 open; open, arrows move, letters jump (type-ahead), Enter / Space / Alt+Up pick, Escape closes without change, Tab closes and moves on. Focus stays on the field (`role="combobox"`, `aria-activedescendant`) | projects (ProjectPicker), 2-4 visible options (SegmentedControl), commands (Menu) |
| `DateInput` | one date as `IsoDate` | `value`, `onChange(iso or null)`, `min`, `max` | |
| `HoursInput` | entering `Hc` | `value`, `onCommit(hc or null)`, `decimals`, `trimZeros`, `maxHc` (default 24 h), `allowNegative` (balances, corrections: "-2,5"), `allowEmpty`, `explainRefusal` (refused text: "Not saved. Enter hours from 0 to 24, ..." below the field; used in Settings), `size`, `invalid`; forwards `ref`, `onKeyDown`; while focused and untouched it follows outside value changes (undo) | display only (HoursValue) |
| `NumberInput` | a whole number (minutes, a count) | `value`, `onCommit(n or null)`, `min`, `max`, `allowEmpty` (default false), `explainRefusal`; same editing as HoursInput | hours (HoursInput) |
| `ClockInput` | entering a clock time (`ClockMinutes`) | same as HoursInput | durations |
| `Checkbox` | on/off inside forms and lists | `checked`, `onChange(bool)`, `label`, `indeterminate` | settings that apply at once (Switch) |
| `Switch` | settings that apply immediately | `checked`, `onChange`, `label` | choices confirmed by a Save button |
| `SegmentedControl` | 2-5 exclusive options, all visible; the track is exactly as wide as its options (never stretched) | `value`, `onChange`, `options` (`icon`, `iconOnly`), `more` (a last segment "More ▾" with a small menu of rare options; shows the chosen one's name), `selectedClassName` (a selected segment with a colour of its own), `aria-label` | navigation between sections (Tabs) |
| `Tabs` | sections within one screen | `value`, `onChange`, `tabs` (`badge`), `idPrefix` | switching screens (sidebar) |
| `Field` | label + one control + hint/error | `label`, `hint`, `error`, `optional`, `inline` | groups of controls (use a heading) |
| `Combobox` | searchable picker in a popover | `getGroups(query)`, `getKey`, `renderItem`, `onSelect`, `trigger`, `footerAction` | projects (ProjectPicker does it) |
| `ComboboxPanel` | the same list inline (drawer, modal) | as Combobox without trigger | |
| `Badge` | small status label | `tone`, `icon`, `solid` | clickable things |
| `Card` | groups related content on a surface | `title`, `subtitle`, `actions`, `padding` none/sm/md | nesting cards; full-width page wrappers |
| `Divider` | separate groups | `orientation`, `label`, `spacing` | |
| `EmptyState` | nothing here yet / no results | `icon`, `title`, `text`, `action`, `size` | errors that need attention (Banner) |
| `Spinner` | something is loading | `size`, `label` | progress that takes > 5 s with known steps |
| `Kbd` | shortcut hint | `keys` "Ctrl+Z" | |
| `Table`, `Th`, `Td`, `Tr` | data tables | Table `maxHeight` (sticky header), `density`; Th/Td `numeric`; Td `muted`; Tr `selected`, `total`, `onClick` | layout grids |
| `FileDropZone` | an entry card that also takes dropped files (wrap the card) | `extensions` (`["txt"]`), `multiple`, `disabled` (while reading), `onFiles(files)`; highlights while a file is dragged over the window, says "Drop file here", a wrong type / too many files gets a quiet line below and nothing happens | the only way to pick a file - keep the button |
| `Banner` | persistent inline message | `tone` info/warning/danger/success, `title`, `action`, `onDismiss` | feedback after an action (toast) |
| `SplitBar` | how a total divides into parts (hours by project, a share) | `segments` (`key`, `value`, `color`), `total` (rest shows the track), `size` xs/sm/md, `marker` (0..1, a reference line), `label` (else decorative) | the only place a number is shown - give it as text too |
| `StatTile` | KPI in a summary row | `label`, `value` (use HoursValue), `sub`, `tone`, `icon` | long lists of figures (Table) |
| `Tooltip` | short hint on hover/focus | `content`, `shortcut`, `placement`, `describe` | essential info (not seen on touch/SR) |
| `Popover` | small anchored panel | `open`, `onClose`, `anchor` (element or point), `placement`, `initialFocus` | forms with many fields (Modal/Drawer) |
| `Menu`, `DropdownMenu`, `useContextMenu` | command lists | items: `label`, `icon` or `dot` (a CSS colour, e.g. a kind's `--color-kind-*-dot`), `detail` (quiet text at the right end, e.g. a count), `shortcut`, `tone: 'danger'`, `disabled`, `checked` (a tickable entry, `menuitemcheckbox`: a tick column for the whole menu, the menu stays open while ticking - a filter with several choices, e.g. the Projects category filter), `selected` (the current choice of a list in the same tick column, `menuitemradio`, display only: the entry runs and closes the menu - the day menu's place of work and absence, the language, a segmented control's "More"; never a "✓" typed into the label), `{ type: 'separator' }`; the icon column is there only when an entry of the menu has an icon or dot (a menu of plain words has no empty gutter); closing gives the focus back (to the button, or for a context menu to the element focused when it opened) | choosing a value (Select/Combobox) |
| `Modal` | blocking dialog (base text size like the screens; footer buttons wrap when their labels are long) | `open`, `onClose`, `title`, `description`, `footer`, `size` sm/md/lg; mark first field `data-autofocus` | yes/no questions (`confirm`), side editing (Drawer) |
| `Drawer` | side panel next to a list | `open`, `onClose`, `title`, `subtitle`, `footer`, `width`, `modal` (default false) | |
| `confirm()` | yes/no question, returns `Promise<boolean>` | `title`, `message`, `confirmLabel`, `cancelLabel`, `tone: 'danger'` | when undo exists - prefer acting + toast with Undo |
| `toast.*` | short feedback after an action | `toast.success/error/info(text, { action, duration })` | errors the user must fix (Banner/Field error) |

Helpers also exported: `cx(...)` (class names), `matchesAllWords`/`queryWords`
(search rule of all pickers), `hasModalLayer()`, types `Tone`, `Placement`,
`PopupTriggerProps` (props for custom triggers: spread onto your button).

## Components - `@renderer/common`

| Component | For | Key props |
| --------- | --- | --------- |
| `HoursValue` | every displayed `Hc` | `hc`, `decimals`, `trimZeros`, `showPlus`, `unit`, `toneBySign`, `tone`, `dimZero`, `zeroText` |
| `useProjectColors` | project colours (see "Project colours") | hook: projectId -> colour (own or category colour; stable identity) |
| `ColourPicker` | colour button with the fixed palette (categories, projects) | `value` (hex or null), `onChange`, `label`, `inherit` (first choice "Like category" = null) |
| `CategoryDot` | category or project colour marker | `category` (colour and tooltip) and/or `color` (wins), `size` |
| `ProjectLabel` | a project anywhere in the UI | `project`, `category?`, `showCode`, `hideDot` (archived = muted + icon) |
| `ProjectPicker` / `ProjectPickerPanel` | choosing a project | `onSelect(id)`, `recentIds`, `excludeIds`, `includeArchived`, `hidePinned` (no "Pinned" group), `onCreate(query)`, `trigger` |
| `ProjectFormDialog` | create a project (e.g. from the picker's "Create project") or edit one: name, code (SAP receiver), category, colour ("Like category" or a palette colour; pinning is not offered) | `onClose`, `project` (edit mode), `initialName`, `initialCategoryId`, `onSaved(id)`; mount only while open |
| `SaveIndicator` | save status | `compact` |
| `ProfileGapNote` | quiet note "Missing in your profile: Last name. These values appear in every SAP line." (nothing when complete) | `onOpenProfile` (adds an "Open profile" button), `className` |
| `UncreditedLink` | quiet clickable line "Uncredited time 0.84 h ›" (work outside the frame time, not credited); nothing when the period has none; opens `UncreditedDialog` (list of days, total, copy as text). Information, never a warning colour | `summary` (`UncreditedSummary`), `periodLabel`, `onOpenDay(date)`, `layout` line/inline |
| `SapDiffLink` | quiet clickable line "Credited differently by SAP +0.15 h ›" (days that keep SAP's value where it differs from the rules), right below `UncreditedLink` and built the same; nothing when the period has none; opens `SapDiffDialog` (list of days with the reason in short words, rules, SAP, difference, total, copy as text). Information, never a warning colour | `summary` (`SapDifferenceSummary`), `periodLabel`, `onOpenDay(date)`, `layout` line/inline |
| `SapMark` | the small quiet "SAP" mark: a day keeps SAP's value where SAP credited differently. Outlined (input border colour), muted text, tiny capitals, no semantic colour. Takes the place of the day's rule mark (cup / clock) in the Timesheet - at most one mark per day; also before "Aus SAP-Zeitnachweis übernommen" in the day panel and in the Check screen. Always next to words that say it (tooltip or text) | `decorative` (default: hidden from screen readers), `className` |
| `TopBarActions` | put view controls into the top bar | children |

## Writing a screen - checklist

1. Layout with plain CSS Modules using tokens; the content area already has page
   padding (see `docs/features/app-shell.md`).
2. Texts: `useT()` with keys in `i18n/en` and `i18n/de`; numbers and dates:
   `useFormat()`. No hard-coded text (the tests check it).
3. Hours: `HoursInput` to edit, `HoursValue` to show. Clock times: `ClockInput`.
4. Projects: `ProjectLabel` to show, `ProjectPicker` to choose; category names via
   `categoryDisplayName`, holiday names via `holidayDisplayName`.
5. Destructive action: `confirm({ tone: 'danger' })`, or do it and offer Undo in a toast.
6. Empty and loading states: `EmptyState`, `Spinner`.
7. Check the screen in light and dark, in English and German, at 1440 x 900 and
   1100 x 700, keyboard only; and at 2560 x 1340 (the owner's maximised window:
   the content frame).
