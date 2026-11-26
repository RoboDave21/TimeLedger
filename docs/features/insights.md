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

| Block | Shows | Source |
| ----- | ----- | ------ |
| Figures row | Target, Worked, Absence, Overtime (green plus / red minus), On projects with the share, Rest on the cost center. A label that does not fit wraps to two lines; the values stay on one line. The Absence tooltip lists Vacation, Doctor's visit, Flextime off, Sick, and Short-time work and Other only when the period has any | `combineSegments` of the period's segments (`PeriodSummary`); tooltips reuse the month panel's texts |
| Quiet line | Working days (days with worked hours), Home-office days, Business-trip days (a business-trip or passive-travel interval), Training days (a training interval or a whole day of training), Vacation days (working days with vacation, a half day counts as one), "Short-time work 5 days" (whole days of Kurzarbeit) - the business-trip, training and short-time counts only when the counted range has any -, flextime balance at the end of the counted range; then, only when the counted range has any, **Uncredited time 1.67 h ›** (work outside the frame time, not credited), which opens the same list of days as the Timesheet's month panel (`UncreditedLink` / `UncreditedDialog` from `@renderer/common`; a row opens the day in the Timesheet); after it, only when the counted range has days that keep SAP's value where SAP credited differently from the rules, **Von SAP anders angerechnet −0,10 h ›** (sum of SAP - rules; `SapDiffLink` / `SapDiffDialog`, the same list as the Timesheet's month panel, see `time-rules.md` "Days with SAP's value") | `summarizeRange` (`workedDays`, `homeOfficeDays`, `businessTripDays`, `trainingDays`, `vacationDays`, `shortTimeDays`), `flextimeSeries`, `uncreditedOf`, `sapDifferencesOf` (`@shared/stats`) |
| Hours over time | Worked hours per bucket stacked by category, the rest (outlined neutral box) on top, the bucket's Target as a line across the bar - always drawn on top of the bars, with a thin halo in the card colour so it reads on any bar colour (`charts/TargetMarker.tsx`, own chart layer `TARGET_MARKER_Z`) -, the total above it | `groupBuckets` (`logic/buckets.ts`): segments grouped into ISO weeks or calendar months, each a `combineSegments`; categories via `hoursByCategory` |
| By category | One bar per category with hours and share of Worked, then the rest. A click filters the project table (again: shows all) | `categoryHours` (`logic/categories.ts`) |
| Top projects | The ten projects with the most hours (project colour: its own or its category's; dot, name, muted code, hours, share). The name column first takes the room the longest name needs (up to 60 % of the row), the bars share the rest; when room is short the code gives way first, a name is cut only when it is really too long (full text on hover). Click opens the side panel; "All projects" scrolls to the table | `InsightsModel.projects` |
| Overtime and flextime | Two panels over the same columns (buckets): on top the running flextime balance at each bucket's end (line) on its own axis (`rangeTicks`: round hours around the values, at least 10 h span; zero only when the values cross it or lie no farther from it than that span), below the overtime per bucket (bars, green / red by sign, signed value) on their own axis (`hourTicks`, zero included, at most 4 steps, room for the label under a negative bar). Hovering either panel marks the same column in both (`syncId`); one tooltip with both values sits in the top panel. Panel heights are constants at the top of `blocks/OvertimeFlextime.tsx` | bucket `summary.overtimeHc`, `flextimeEndHc` |
| Weekdays | Average worked hours per weekday on normal working days (worked hours, no absence, no holiday) against the weekday's schedule | `weekdayAverages` (`@shared/stats`) |
| All projects | Every project with hours in the period (project colour dot; archived ones marked): category, code, hours, share, days with hours, first and last day (without the year when the period lies in one year); total of the visible rows. Long names wrap; headers may wrap, so all columns fit at 1024 px | `total.byProject` + `projectUsage(data, range)` |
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
  German Excel opens it correctly.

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
| `logic/projectTable.ts`, `logic/csv.ts` | Table filter / sort / totals, CSV text |
| `parts/*` | Page header, figures row, block frame, `periodTitle.ts` (the period in words: header and the uncredited-time list) |
| `charts/*` | Chart colours, axes, ticks (`hourTicks` with zero, `rangeTicks` for a balance; + test), tooltip, legend, target marker, bar list; a frame can stack several panels (`ChartFrame` `heights`) |
| `blocks/*` | The five chart blocks (+ `overtimeBarLabel.tsx`, the signed value above / below an overtime bar) |
| `table/*`, `panel/*` | Project table with toolbar and sortable headers, side panel |
