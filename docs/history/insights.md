# Insights - decision history

## 2026-11-30 - The rest is a plain grey bar, without a frame

In "Verlauf" the rest ("Rest, Kostenstelle") was a pale fill with a frame drawn inside
(`InsetBar.tsx`), while "By category" already showed it as a plain grey bar and every
category bar has no frame. The owner found the one framed part odd. Now the rest is one
plain neutral grey everywhere (`--color-chart-rest` = `--color-border-strong`, 1.8 to
the card in both themes, so it needs no edge); `InsetBar.tsx` and
`--color-chart-rest-line` are gone. It still never looks like a category: categories
are coloured, the rest is the only grey.

## 2026-11-27 - CSV text cells that look like formulas get a leading '

A project name, category or receiver starting with `=`, `+`, `-`, `@`, a tab or a
carriage return would run as a formula when the CSV is opened in Excel (review of
0.5.2). Such text cells now start with `'`, which Excel shows as text. Only text
columns: the hours (which can be negative, "-1,50") must stay numbers. Considered:
quoting alone - Excel still evaluates a quoted "=..." field.

## 2026-11-13 - No pie or donut charts

The owner's old Excel had two pie charts for one period. Pies make shares hard to
compare (angles), cannot show more than a handful of parts and cannot show a time
axis. Horizontal bars starting at zero with the hours and the share as text answer
"where did the time go" better and stay readable with fifty projects. The same rule
is in `docs/DESIGN.md` ("Charts") for later screens.

## 2026-11-13 - Figures come from week segments, like the month panel

The page cuts the period into week segments (`summarizeRangeSegments`, new in
`@shared/stats`) and adds them with `combineSegments`, the function behind the
Timesheet's month panel. This keeps "rest per segment" and week-level hours exactly
as there, so a month shows the same numbers on both screens (tested on the demo
data). `summarizeRange` would give a different Target (schedule instead of the
owner's Target with absences deducted), so it is used only for day counts.

## 2026-11-13 - Days after today never count

Every figure uses the period cut at today. The only visible difference to the
Timesheet: for the running month the month panel includes planned future absences in
Absence; Insights does not.

## 2026-11-13 - Weeks up to three months, months beyond

A year has 12 month buckets; a month or a quarter (up to 92 days) shows ISO weeks, so
there are always enough bars to see a development and never more than ~14. A week
that crosses a month border is one bucket. The project side panel always shows months.

## 2026-11-13 - Weekday averages use normal working days only

Days with an absence (also half days and doctor's visits) and holidays are left out of
the average, otherwise a half day of vacation would pull Friday's average down. The
reference is the weekday's schedule from the settings ("the target of that weekday"),
not an average of effective targets, so the owner sees his plan.

## 2026-11-13 - Ranked lists are HTML bars, time series are recharts

"By category", "Top projects" and the side panel's months are horizontal bars built
from `SplitBar` in a list: names never get cut by an SVG, rows are real buttons
(keyboard, focus ring) and the numbers are plain text. Charts with a time axis or a
target marker use recharts.

## 2026-11-13 - Chart colours are CSS variables, no animation

Colours are passed to recharts as `var(--color-...)` strings; the browser resolves
them when painting, so both themes work without reading the variables in script and
without re-rendering on a theme switch. New tokens `--color-chart-*` (worked, rest,
rest line, target, balance, grid, axis, cursor). Animations are switched off
(`isAnimationActive={false}`): charts never animate on a re-render and
`prefers-reduced-motion` needs no special case.

## 2026-11-13 - The rest is an outlined neutral box

The default "Cost center" category colour is a slate grey, nearly the same as a grey
"rest" would be. The rest is therefore drawn as a light box with an outline
(`--color-chart-rest` / `--color-chart-rest-line`), which also reads as "not filled
with a project". It is always named in tooltips, legend and tables.

## 2026-11-13 - Target as a line across the bar

The target of each bucket is drawn by an invisible overlay bar on a hidden second
x-axis (same band and width as the visible bar) whose value is max(total, target); its
shape draws the target line and the total label at the right height. Value axes use
round hour steps (`charts/ticks.ts`) and always include zero.

## 2026-11-13 - "Open in Projects" uses a navigation parameter

`NavParams.projectId` (new) asks the Projects screen to open that project's edit
dialog. The Projects screen reacts only to a new navigation, so later edits do not
reopen the dialog.

## 2026-11-14 - Fixes from the full app test

- **Top projects: the name before the bar.** The bar list is one grid whose rows share
  the columns (subgrid), so bars still start at the same place; the name column is
  `fit-content(60%)` (the longest name's width, at most 60 %), the bar takes the rest
  (at least 5rem). The muted code shrinks long before the name. Before, a fixed
  1.1 : 1 split cut "Plant Alp..." at 1280 px while the bar had room to spare.
- **All projects at 1024 px:** narrower cell padding, headers that may wrap, names that
  wrap instead of being cut, and first / last day without the year when the period
  lies in one year ("20. Jul" instead of "20. Jul 2026"). No sideways scrollbar any
  more; the CSV export still writes full dates.
- **Figures row:** labels wrap instead of being cut ("Rest, Kostenstelle" at 1024 px);
  a subgrid keeps all values on one line.
- **Overtime bar labels** move past the flextime line's point when it would sit on
  them (`charts/barLabel.ts`); the point's height is derived from the bar's own pixel
  scale, so no chart internals are needed.
- **Side panel below the top bar**, like the Timesheet's day panel, so the Flextime and
  Vacation chips stay visible.
- **"Today" in a custom range** keeps the range's length and ends it today - kept as
  it was, now documented.

## 2026-11-14 - Uncredited time in the quiet line

The period's uncredited time (work outside the frame time, not credited) sits at the
end of the quiet line under the figures, only when there is any, and opens the same
list as the Timesheet's month panel (same component, same numbers from
`uncreditedOf`). It is not a seventh figure tile: it is information the owner looks up
before calling HR, not a figure he reads every day. A row opens the day in the
Timesheet (no day panel from here: the Timesheet's panel state is not reachable from
another feature).

## 2026-11-17 - Overtime and flextime: two panels, two scales

The owner found the overtime bars tiny: the one value axis went up to the flextime
balance (~200 h in his data), so 6 h of overtime in a week was a thin line. The block
is now two stacked panels over the same columns (same buckets, margins and axis
width, so the columns line up): the balance line on top (about 50 % of the height),
the overtime bars below with the x axis. Decisions:

- **Bars:** their own axis, round hours via `hourTicks`, always with zero, at most 4
  steps (the panel is low). When there are labelled negative bars, the domain gets a
  few pixels' room below the lowest tick so the label under the bar never sits on the
  x-axis text.
- **Balance axis without zero when far from it** (`rangeTicks`): zero stays when the
  values cross it or lie no farther from it than their spread (at least 10 h) - so at
  most about half the panel is empty. A 150-190 h balance gets a 150-190 h axis
  instead of being squeezed into the top fifth. The axis always spans at least 10 h,
  so a balance moving by 1 h is not drawn as a cliff (the demo month, 6.4-7.5 h, keeps
  0-8 h). Only a line may do this; bars still start at zero (docs/DESIGN.md).
- **One tooltip:** both panels share a `syncId`, so hovering either marks the same
  column in both; the tooltip with both values (balance first, as the panel order)
  is drawn by the top panel only, the bottom panel shows just the column highlight.
- **`charts/barLabel.ts` removed:** with the bars in their own panel no line point can
  sit on a label; the label is now a plain above / below rule (`overtimeBarLabel.tsx`).
- **Easy to adjust:** panel heights (136 / 132 px, total 268 px vs 240 before) and the
  label room are constants at the top of `blocks/OvertimeFlextime.tsx`; the 10 h
  minimum span is `rangeTicks`' third parameter.

## 2026-11-26 - Target line always on top of the bars

The owner saw the target line of "Hours over time" sometimes in front of a bar and
sometimes behind it. Cause: Recharts 3 (since 3.4) draws every `<Bar>` into one shared
SVG layer (z-index 300) through a React portal, and inside that layer the order is
the order the bars were **mounted**, not the order they are written in the chart. The
target line is an invisible overlay bar written last; a category bar that only
appears after a period change (a category with no hours in the first period shown)
mounts later and was appended after it, so its boxes covered the line. Fix: the
overlay bar gets its own layer `TARGET_MARKER_Z` (bar + 50: above all bars, below
hover highlights, lines and labels), in Hours over time and Weekdays. The line also
got a 4 px halo in the card colour (`--color-surface`) under its 2 px stroke: the line
is the text colour, which on a dark category bar (light theme) or a light one (dark
theme) was hard to see.

## 2026-11-26 - New layout: Verlauf, the year in days, no "Top projects"

The owner found "Überstunden und Gleitzeit" shifted, with much empty space above it,
and asked for the whole page to be redesigned. Causes (measured on the demo data):
blocks stood in pairs aligned to the top, so the taller "Top projects" left a ~145 px
hole under "By category"; the Weekdays explanation wrapped and pushed its chart down;
the two time charts had different widths, so a month stood at different places; each
block spent ~85 px on title and sentence before its chart. The owner chose variant A
of the sketch `docs/design/kind-colours-and-insights/` (Part 2) with his changes:

- **One "Verlauf" card**: worked hours, overtime and flextime balance as three panels
  over the same columns, each with its own axis and label; the former two charts and
  their separate legends are gone. The flextime balance at the end of the period is
  the value at the line's last point (it was in the quiet line).
- **"The year in days"** (new): one square per working day in the Timesheet's kind
  colours, click opens the day. A worked day with part of it away is half filled
  (the sketch had no such case; counting a doctor's visit as a rosé day would
  overstate it, leaving it grey would hide a half vacation day). For a **month or a
  range up to six weeks** the days stand in one row (as the sketch says) with their
  day numbers; a longer custom range shows only its own weeks as columns.
  **Deviation from the sketch:** the counts stand as a legend line **under** the
  squares, not in a column to their right - beside the squares the list was twice as
  high as the grid and left an empty area under it (the original complaint), and the
  squares get the full width. Days without anything recorded are dashed (the sketch
  had none), so a year that starts in the middle reads correctly.
- **No "Top projects"**: the table, sorted by hours, shows the same; its hours carry
  a bar in the project colour measured against the largest visible row.
- **By category and Weekdays** share one row with equal height (also at 1024 px).
- **Explanations in an ⓘ** next to each title; the sentence no longer pushes content
  down. While a category filter is set, its name stays visible in the title line.
- **No "Abwesenheit" squares** in the figures row (the year in days shows it).

## 2026-11-30 - Partial home-office days, rings inside the squares, the rest's width

- **Half green for a day only partly at home.** "The year in days" drew every day with
  any home-office interval fully green. Now only a day whose work was entirely at home
  is (`DayComputed.homeOfficeOnly`, from the intervals: every work interval -
  office, home office, business trip, passive travel, training - is home office; time
  away such as a doctor's visit or flextime does not count against it). A day with home
  office plus office or training gets the diagonal of a half-day absence: half green,
  half the office look. No hour figure uses the new flag.
- **Colour: one stronger green for whole and partial days.** The "breath of green" fill
  of a whole day hardly differs from white in the light theme and not at all in the dark
  one, so a half-green diagonal in that colour would not show. A first build drew the
  green half in the home-office edge colour, which made a partial day look greener than
  a whole one; the owner chose to fill **both** with the edge colour
  (`--color-kind-homeoffice-dot`, edge a touch darker by `color-mix` with the
  home-office text colour). This deviates from "breath of green" (colours round 2
  SPEC) for the year squares only; the Timesheet's badge and cells stay as they were.
- **Business trip still wins**; its hover text now says "partly home office" (a trip day
  with home office always is).
- **A worked day with an away part** (half vacation, doctor's visit) keeps "away colour |
  place colour"; its place half is green when *any* of its work was at home. A square has
  room for one diagonal; the away part says more, and the hover text says "partly".
- **Counts:** a partial day still counts as a home-office day - the same as the figure
  "home-office days" (any interval), and office + home office + business trip stay the
  working days. The tooltip says how many were partial; "Half green: partly home
  office" explains the swatch. Counting it as office instead would hide the home-office
  part entirely.
- **Today and hover rings inside the square** (1.5 px, negative offset): the outer 2 px
  ring spilled across the 2-3 px gap onto the neighbours. Hovering today keeps the
  accent colour.
- **Verlauf:** the grey rest had `stroke` on the bar; an SVG stroke is centred on the
  outline, so the rest was one line wider than the coloured bars below. It is now drawn
  by `charts/InsetBar.tsx`: full-width fill, the edge half a line inside. The edge stays,
  because the rest's grey alone is close to the card colour in the dark theme.

## 2026-11-30 - Verlauf: every column sorted by size

The owner saw the order of the coloured parts change when he switched between month
and year. The stack had no size order at all: it followed the category list, so which
part happened to be largest at the bottom depended on the period. He wants the largest
part at the bottom and the smallest on top, always. Recharts stacks its bars in one
order for all columns, so the bars are now **layers by rank** (layer 0 = each column's
largest category) and every cell takes its category's colour (`Cell`). The legend keeps
the category order (it names the colours, not the size); the tooltip lists the
column's categories largest first. The grey rest stays on top: it is not a category.

**Follow-up the same day:** the owner still saw the order flip after switching from a
month without project hours (grey columns only) back to one with hours, and between
month and year. Cause: recharts 3 stacks bars in the order they *register* (mount), not
in JSX order. A layer that mounts later - because the new period has more categories
than the last one - lands on top of the stack, even above the grey rest; after a period
with no layers at all, every layer came after the rest. Reproduced in `dev:web` (month
with 4 layers -> year with 5: the fifth sat above the rest). Fix: the hours chart gets
`key={layers-<count>}`, so it is built afresh whenever the number of layers changes and
the layers register bottom to top again. Checked by reading the bar positions in the
page after month / year / previous-month switches: every column sorted, rest on top.
