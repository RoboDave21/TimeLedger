# Insights (Auswertung)

The statistics screen. For a chosen period it answers three questions: how much did I
work, where did the time go, and how did it develop. Code:
`src/renderer/features/insights/`. Decisions: `docs/history/insights.md`. Chart rules:
`docs/DESIGN.md`, "Charts".

## In plain language

- **Period** (top bar): **Year** (default: the current year), **Month** or **Custom
  range**, with previous / next and **Today**. A custom range is edited with From / To
  fields in the page header. "Next" stops at the period that contains today.
  **Today** shows the same kind of period around today: the current year or month; a
  custom range keeps its length and is moved so that it ends today (e.g. 15 Oct -
  14 Nov for a 31-day range).
- **Days after today never count.** A running year or month is counted up to today
  (the header says "Up to today, 13 Nov 2026"). A period that starts after today shows
  an empty state with a "Today" button.
- Every figure, chart and table follows the period. Without worked hours in the period
  the screen shows an empty state instead.

## What each block shows and where its numbers come from

All numbers are computed by `logic/insightsModel.ts` (`buildInsights`) in one pass from
the data, memoised by `useInsightsModel` on the parts of the data it reads. The period
is cut at today (`countedRange`), split into week segments
(`summarizeRangeSegments` in `@shared/stats`) and added up with `combineSegments` -
the same function the Timesheet's month panel uses, so a month shows the same figures
there and here (a test checks this on the demo data).

The page, top to bottom: figures row, quiet line of links, **Verlauf**, **The year in
days**, **By category** next to **Weekdays** (two cards of equal height, side by side
down to 1024 px), **All projects**. Each block's explanation is in the ⓘ next to its
title (tooltip and accessible name); the charts keep their hidden data tables for
screen readers.

| Block | Shows | Source |
| ----- | ----- | ------ |
| Figures row | Target, Worked, Absence, Overtime (green plus / red minus), On projects with the share, Rest on the cost center. A label that does not fit wraps to two lines; the values stay on one line. The Absence tooltip lists Vacation, Doctor's visit, Flextime off, Sick, and Short-time work and Other only when the period has any | `combineSegments` of the period's segments (`PeriodSummary`); tooltips reuse the month panel's texts |
| Quiet line | Only when the counted range has any: **Uncredited time 1.67 h ›** (work outside the frame time, not credited), which opens the same list of days as the Timesheet's month panel (`UncreditedLink` / `UncreditedDialog` from `@renderer/common`; a row opens the day in the Timesheet); after it **Von SAP anders angerechnet −0,10 h ›** (sum of SAP - rules of the days that keep SAP's value where SAP credited differently; `SapDiffLink` / `SapDiffDialog`, see `time-rules.md` "Days with SAP's value"). Without either the line is not there. The day counts moved to "The year in days", the flextime balance at the end of the period to "Verlauf" | `uncreditedOf`, `sapDifferencesOf` (`@shared/stats`) |
| Verlauf ("Over time", "pro Monat" / "pro Woche") | Three panels over the **same columns** (buckets), each with its own value axis and a small label: **Ist-Stunden** - worked hours stacked by category, **each column sorted on its own: the largest category at the bottom, the smallest on top** (so month, year and week columns never swap the order; equal amounts keep the category order - `logic/stackOrder.ts` `largestFirst`; the bars are layers by rank, each cell in its category's colour), the rest (a plain neutral grey without a frame, `--color-chart-rest`, as in "By category") on top, the bucket's Target as a line across the bar, always drawn above the bars with a thin halo in the card colour (`charts/TargetMarker.tsx`, own chart layer `TARGET_MARKER_Z`), the total above it; **Überstunden** - the overtime per bucket (green / red bars with the signed value; `hourTicks` with zero, at most 4 steps, room for the label under a negative bar); **Gleitzeitsaldo** - the running balance at each bucket's end (line, its last value written at the last point; `rangeTicks`, zero only when the values cross or lie near it). The category legend shares the line with the first panel's label. Hovering any panel marks the column in all three (`syncId`); one tooltip in the top panel names every value (categories largest first, rest, Worked, Target, Overtime, Flextime balance). Panel heights are constants at the top of `blocks/timeline/panels.tsx` | `groupBuckets` (`logic/buckets.ts`): segments grouped into ISO weeks or calendar months, each a `combineSegments`; categories via `hoursByCategory`; bucket `summary.overtimeHc`, `flextimeEndHc` |
| The year in days ("The month in days", "The period in days") | One square per working day of the whole period in the Timesheet's kind colours: white (with an edge) worked in the office, pale blue home office (filled with the home-office edge colour, a little stronger than the Timesheet's quiet blue badge; half blue - the diagonal of a half-day absence, the same blue - when only part of the work was at home and the rest in the office or at a training), apricot a business trip (also passive travel; it wins over home office on the same day), strong leaf green vacation, violet flextime off, olive short-time work, rosé sick and doctor's visit, neutral other absence (in the dark theme a dark fill with a light edge), a public holiday fine diagonal lines on the card without a fill (a tile of whole pixels: every line exactly 1 px) (its day number in the full text colour), holiday grey a weekend or other day without a schedule (as the Timesheet's columns), dashed nothing recorded, outlined after today (not counted), today with a thin accent ring drawn inside the square (the hover ring too - an outer ring spilled onto the neighbours across the 2-3 px gap). A worked day with part of it away (half a vacation day, a doctor's visit) is half filled in that kind's colour, the other half in its place's colour; its place half is home-office green when any of its work was at home (a square has room for one diagonal: the away part matters more, "partly" is in the hover text). Rows Mon - Fri (Saturday / Sunday only when the period has a scheduled or worked day on them). **Year, or a range longer than six weeks:** one column per ISO week (only the range's weeks), the month named above the week of its first day, labels Mo / We / Fr in a fixed 22 px column (whole pixels, so the squares and their lines stay sharp). **A month, or a range up to six weeks:** the days in one row grouped by week ("KW 46" above), each square with its day number. Hover: the date and what the day was ("Worked 8.25 h · Doctor's visit 1.5 h", "Worked 8 h · Home office", "Worked 8 h · Partly home office" when only part of the work was at home, "Worked 8 h · Business trip · Partly home office" when both, "Holiday: Easter Monday"); a click opens the day in the Timesheet with "Back to Insights" (not for days after today). Below, the legend with the counts in two lines: **Working days N** with Office, Home office, Business trip (counted by square: a day with both counts as a business trip, the tooltips say so; office + home office + business trip = working days). A day only partly at home **counts as home office** - like the figure "home-office days" (any home-office interval); the Home office tooltip then says how many of them were only partly at home, and "Half green: partly home office" with its swatch follows in the same line; **Away** with Vacation, Flextime off, Sick / doctor's visit (one entry, its tooltip has both counts), Holidays always (hatched swatch), "No working day" (grey swatch, no count) when the squares show a weekend or another day without a schedule, Short-time work, Other absence, Nothing recorded only when there are any, and "Half filled: part of the day" when a square is. A quiet "Of which: Training" line only when there are training days | `buildPeriodDays` (`logic/periodDays.ts`) on the counted range's computed days: per day `dayMark` (worked first - with its `place` home office / business trip, and `homeOfficePart` when not every work interval was home office (`DayComputed.homeOfficeOnly`) - then a holiday on a scheduled day, then the away kind with the most hours); counts per kind = whole days plus parts of worked days, office / home office / business trip = worked squares by place, `homeofficePart` = of those home-office squares the partial ones. Working days and training from `summarizeRange` (its `homeOfficeDays` - every day with home office - stays in the model but is not shown) |
| By category | One bar per category with hours and share of Worked, then the rest. A click filters the project table (again: shows all); while a filter is set the title line says "Project list: <category>" | `categoryHours` (`logic/categories.ts`) |
| Weekdays ("average on working days") | Average worked hours per weekday on normal working days (worked hours, no absence, no holiday) against the weekday's schedule | `weekdayAverages` (`@shared/stats`) |
| All projects | Every project with hours in the period (project colour dot; archived ones marked): category, code, hours with a **bar in the project colour** (its own or its category's) measured against the largest **visible** row (after category filter and search), share, days with hours, first and last day (without the year when the period lies in one year); total of the visible rows. Sorted by hours, its first rows are the largest projects (the former "Top projects" card was dropped). Long names wrap; headers may wrap, so all columns fit at 1024 px (the bar narrows there) | `total.byProject` + `projectUsage(data, range)` |
| Project side panel | The project's total (bars in the project's colour; the subtitle dot is its category's), share, days with hours, for a project with sub-positions its hours **by sub-position** (and "Project itself" for hours on the project directly; `panel/SubPositionSplit.tsx`, `targetUsage`) and hours per month (from its first month with hours); "Open in Projects" opens its edit dialog there. It starts below the top bar, so the Flextime and Vacation chips stay visible | `projectSeries(model.months, id)`; navigation `goTo('projects', { projectId })` |

**Buckets:** weeks when the period is three months (92 days) or shorter, months
otherwise (`bucketKindFor`). A week that spans two months is one bucket (its two
segments joined). A week bucket made only of weekend days without hours (a month
starting on a Sunday) is left out, like the Timesheet leaves out such a week.

**Week-level ("whole week") hours** count where their segment starts: a custom range
that starts in the middle of a segment does not get that segment's week-level hours
(they belong to the period containing the segment start), like everywhere else.

**Share** is always hours / Worked of the period, whole percent. The rest is per
segment `max(0, worked - assigned)`, so categories + rest = Worked (+ any
over-assignment).

## Project table

- Search: every typed word must appear in the name or code (the pickers' rule).
- Category filter (select or a click in "By category"); only categories with hours in
  the period are offered.
- Sort: click a column header (Enter on keyboard); the same column flips the direction.
  Numbers and dates start with the biggest / latest, text with A.
- **Export CSV** writes exactly the visible rows (filter, search and sort applied)
  through `saveTextFile`: semicolon-separated, hours with the language's decimal
  separator ("12,50" in German) and no thousands separator, share as a whole number,
  dates as YYYY-MM-DD, archived marked "yes"/"ja"; UTF-8 with byte order mark, so a
  German Excel opens it correctly. A text cell (project name, category, receiver)
  that starts with `=`, `+`, `-`, `@`, a tab or a carriage return gets a leading `'`,
  so Excel shows it as text instead of running it as a formula (`csvText`); hours,
  shares, day counts and dates are never changed (negative hours stay numbers). The
  suggested file name counts only as a name: the save dialog always starts in
  Documents.

## Known differences

- For the **running month** the Timesheet's month panel counts planned absences of
  future days (e.g. a vacation day booked for next week) in Absence; Insights counts
  only up to today. Target, Worked, Overtime, On projects and Rest are the same.

## Files

| File | Purpose |
| ---- | ------- |
| `InsightsView.tsx`, `InsightsTopBar.tsx`, `useInsightsModel.ts` | Screen, period controls, memoised model |
| `state/insightsUi.ts` | Period, table filter / search / sort, open side panel (session only) |
| `logic/period.ts` | Year / month / custom periods, shifting, "Today", counted range, bucket kind |
| `logic/insightsModel.ts`, `logic/buckets.ts`, `logic/categories.ts` | The figures of a period |
| `logic/periodDays.ts` | "The year in days": the mark of each day, week columns, counts, row or grid layout (+ test) |
| `logic/projectTable.ts`, `logic/csv.ts` | Table filter / sort / totals, CSV text |
| `parts/*` | Block frame with the ⓘ (`Block.tsx`), label with a tooltip (`TipLabel.tsx`), page header, figures row, `periodTitle.ts` (the period in words: header and the uncredited-time list) |
| `charts/*` | Chart colours, axes, ticks (`hourTicks` with zero, `rangeTicks` for a balance; + test), tooltip, legend, target marker, bar list; a frame can stack several panels with a label each (`ChartFrame` `heights`, `labels`) |
| `blocks/timeline/*` | "Verlauf": the card (`Timeline.tsx`) and its three panels (`panels.tsx`) |
| `blocks/days/*` | "The year in days": the card (`DaysBlock.tsx`: hover text, click), the squares (`DayCells.tsx`), the legend with counts (`DayCounts.tsx`), the words of a day (`dayText.ts`) |
| `blocks/ByCategory.tsx`, `blocks/Weekdays.tsx`, `blocks/overtimeBarLabel.tsx` | By category, Weekdays; the signed value above / below an overtime bar |
| `table/*`, `panel/*` | Project table with toolbar, sortable headers and the hours bar; side panel |
