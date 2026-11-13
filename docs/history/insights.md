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
