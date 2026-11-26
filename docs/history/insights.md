# Insights - decision history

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
