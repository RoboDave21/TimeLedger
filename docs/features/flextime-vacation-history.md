# Check > Flextime and vacation (TimeLedger next to SAP over the years)

The owner's question: "Were flextime and vacation booked correctly over months and
years?" The **Check** screen (German **Prüfen**) has two tabs: **SAP time statement**
(`sap-statement-check.md`, one statement day by day, unchanged) and **Flextime and
vacation** (German **Gleitzeit und Urlaub**, this document). The second tab puts
TimeLedger's balances next to SAP's monthly balances that the import of old years
stores (`sapBalances.json`, `sap-old-years-import.md`). It only reads; the one fix it
offers ("Adjust carry-over") is the statement check's own. Sketch:
`docs/design/old-years-import/index.html`, section 4 (variant A).

## What the owner sees

- **No SAP balances stored:** a calm empty state "Noch keine SAP-Stände - Importiere
  SAP-Zeitnachweise unter Import › SAP-Zeitnachweise, dann siehst du hier TimeLedger
  und SAP über die Jahre." with **Zum Import** (opens that Import tab).
- Otherwise a segmented control **Gleitzeit | Urlaub** and a source line ("Okt 2023 –
  Okt 2026 · SAP-Stände aus 35 Zeitnachweisen"; for vacation "Urlaubsjahr 1. Sep –
  31. Aug · Einstellungen › Urlaub" with a link to that section).
- **One sentence on top** (info icon, card):
  - flextime: "Seit Oktober 2023 endet jeder Monat in TimeLedger wie bei SAP." - or
    "… - bis auf **Oktober 2026**: SAP hat **0,25 h mehr**." (the first month in
    which a difference arose; with several: "Unterschiede entstehen in 3 Monaten,
    zuerst …"). The button on the right opens that month: **Oktober 2026 prüfen**
    (switches to the first tab) when the first tab holds a statement of that month,
    else **Oktober 2026 öffnen** (the month in the Timesheet, with "Zurück zum
    SAP-Abgleich").
  - vacation: "Jedes Urlaubsjahr endet in TimeLedger wie bei SAP." - or "… - bis auf
    **2026/27**: SAP hat Ende Oktober **8,50 h mehr Resturlaub**." with
    **Übertrag anpassen** for that year (the statement check's fix and confirm:
    sets the year's carry-over so the rest at the compared month end equals SAP's;
    one undo step; not offered beyond 999 h).
- **Flextime chart** (one card, `history/FlexChart.tsx`): the balance at every month
  end. TimeLedger is the flextime line (`--color-chart-balance`), SAP's month end a
  small circle on it, a month that differs a square in the warning tone, a month
  without statement a gap with "Feb fehlt" at the bottom, a reset labelled "auf 40 h"
  under its point. Legend above, tooltip per month (TimeLedger, SAP or "kein
  Zeitnachweis", difference), hidden table for screen readers. Up to 18 months every
  month is a tick, beyond only each January (the year).
- **Flextime table**, one row per calendar year ("2023 ab Okt", "2026 bis Okt"), a
  click on the year opens its months:

  | Column | Meaning |
  | ------ | ------- |
  | Anfang | Balance at the end of the day before the month / year |
  | Tage (Plus und Minus) | Sum of the days' flextime changes (green / red) |
  | Auszahlung | The monthly payout taken off at the month end (Settings rows); "keine" (tooltip) in a month without payout |
  | Zurücksetzen (auf 40 h) | Flextime corrections whose note is the stored "Zurücksetzen auf 40 h" / "Reset to 40 h" |
  | Sonstige Korrekturen | Every other flextime correction (junction, missing month, recalculation, HR, ...) |
  | Ende TimeLedger | Anfang + Tage − Auszahlung + Korrekturen - always |
  | Ende SAP | SAP's month end (read-only tint), see "Which SAP figure" |
  | Unterschied | "stimmt" (muted), else SAP − TimeLedger signed in success / danger; the row gets the warning background |

  Under a correction value its note in small text ("Februar 2025 fehlt",
  "Nachberechnung laut SAP"; the standard reset note is left out, the column says
  it; "+1" when a month has more). A click on the value opens **Settings > Gleitzeit**
  (or **Urlaub**) with the corrections of that date marked and scrolled into view. A
  click on a month name opens the month in the Timesheet. A month without statement
  keeps its TimeLedger figures; the two SAP columns read "kein Zeitnachweis". A year
  row shows SAP's end only when SAP has the year's last month; its difference is the
  year end's, or "2 Monate anders" when only months inside it differ.
- **Vacation table**, one row per vacation year ("2025/26" when the year does not
  start on 1 January; "ab Okt 2017" when SAP starts later, "läuft, bis Okt" for the
  running one): Übertrag, Anspruch, Korrekturen (value + note, e.g. "laut SAP"; a
  click opens Settings > Urlaub), Genommen, Rest TimeLedger, Rest SAP (tinted),
  Unterschied. Always: Übertrag + Anspruch + Korrekturen − Genommen = Rest.
- A footnote under each table says the rule and what a click does.

## How the figures are computed (`src/shared/stats/`)

One source of truth: the same pieces `flextimeBalance` and `vacationRemainingAt` add
up, so every month end equals what Settings and the top-bar chips show for that date.

- **Flextime chain** (`flexChain.ts`): months from SAP's first to last stored month,
  from the flextime start month on (before it TimeLedger keeps no balance; when every
  stored month lies before it, the tab says so). One pass over the stored days
  (`computeDay(...).flexDeltaHc` from the start date on), the corrections dated in each
  month, the payouts (`payoutsBetween`; skipped months via `monthPayout`). The first
  start is `flextimeBalance` of the day before. Which correction is a reset is told by
  the caller (`isResetCorrection`, renderer: the stored note in either language) -
  the shared logic holds no user text. Tested against `flextimeBalance` at every
  month end (`balanceChain.test.ts`).
- **Which SAP figure** a TimeLedger month end is compared with (`flexChainSap.ts`
  `readSapMonthEnd`): TimeLedger's month end is after the monthly payout; SAP prints
  its end ("GLZ-Saldo akt. Periode") before a payout it does not print, and the next
  statement's start ("GLZ-Saldo Vorperiode") after it - and after a reset at the
  month change, which TimeLedger books on the next month's first day. When SAP has
  both figures:
  - they agree: that value;
  - the next start is the printed end less TimeLedger's payout of the month: the
    next start (SAP paid out the same);
  - the printed end less the payout plus TimeLedger's corrections dated on the next
    month's first day (a reset) is the next start: the printed end less the payout;
  - else nothing TimeLedger knows explains SAP's step: the month is **unclear**
    (`sapUnclear` with both figures) - the SAP cell shows the printed end and below
    it "Folgemonat beginnt …", the difference cell says "unklar" (tooltip: look at
    both statements; the month is not compared), the row gets the warning tint and
    the year row says "1 Monat unklar". No value is picked to agree with TimeLedger
    (two different TimeLedger month ends must not both "agree").
  With only one figure (the latest month has no next start) the printed end or the
  printed end less TimeLedger's payout counts, whichever is closer to TimeLedger's
  end plus the difference carried from the month before (`sapMonthEnd`). Tolerance
  0,01 h.
- **Where a difference arose:** the difference is cumulative (a day that differs in
  July keeps every later month different until a correction). Each month's **step**
  (its difference minus the last compared month's) names the months where something
  new happened; the sentence names the first of them. All months that differ get the
  warning tint and the square in the chart.
- **Vacation** (`vacationChain.ts`): the vacation years SAP has a "Resturlaub" in
  (a late reprint's "Resturlaub 0,00" is stored or loaded as unknown, so it is no
  value here - `sap-statement-check.md`, "Late reprints")
  (a month belongs to the vacation year its last day lies in). Each year is compared
  at the end of its last month SAP has - the year's end for a complete year, the
  latest statement for the running one. Rest = `vacationRemainingAt(compareDate)`
  (the statement check's figure); Korrekturen = vacation corrections from the year's
  start to that date; Genommen = Übertrag + Anspruch + Korrekturen − Rest (the
  vacation days up to that date). For a complete past year Rest and Genommen equal
  `vacationSummary` (Settings). Each year's carry-over is stored on its own, so a
  difference never runs into the next year.

## Decisions

- "Genommen" counts up to the **compared month end**, not up to today (the sketch's
  note said "bis heute"): SAP's rest is the rest at that month end, so vacation taken
  after it would show as a false difference. For the running year this is why "Rest
  TimeLedger" can differ from the top-bar chip (which counts up to today and planned
  days); the footnote says so.
- The reset column is decided by the correction's **note** (as the brief said); a
  reset the owner typed with another note lands in "Sonstige Korrekturen" with its
  note shown.
- A month without statement keeps its TimeLedger figures in the table (one quiet row
  with "kein Zeitnachweis" in SAP's columns), so the year's sums still add up.
- The chart's TimeLedger line breaks at a month without statement, as in the sketch.
- After the import of old years, the done state's second button is now **Gleitzeit
  und Urlaub prüfen** and opens this tab.

## Browser preview

The demo data (`?reset`) has SAP balances from the flextime start to last month
(`shared/demo/demoSapBalances.ts`): equal to the demo's own balances, except one month
without statement (three months before last month) and last month, which takes the
demo statement's figures (flextime differs, SAP's rest 8,50 h higher - so "Übertrag
anpassen" has something to do). Importing the fictitious old years under Import ›
SAP-Zeitnachweise adds Oct 2023 – Dec 2025 with payouts, a reset, a missing month
and a recalculation.

## Where the code is

| What | Files |
| ---- | ----- |
| Chain, SAP figure, years, vacation years (pure, tested) | `src/shared/stats/flexChain.ts`, `flexChainSap.ts`, `vacationChain.ts`, `chainTypes.ts` (+ `balanceChain.test.ts`) |
| Tabs of the Check screen, its UI state | `renderer/features/importer/CheckView.tsx`, `state/checkUi.ts` (tab via `params.section` 'statement' / 'history', Back / Forward) |
| The tab | `features/importer/history/` `HistoryFlow.tsx` (empty state, segments), `FlexHistory.tsx`, `FlexChart.tsx`, `FlexTable.tsx`, `FlexCells.tsx`, `VacationHistory.tsx`, `VacationTable.tsx`, `SummaryLine.tsx`, `useMonthNames.ts`, `History.module.css` |
| Screen logic (+ `historyLogic.test.ts`) | `features/importer/logic/historyModel.ts` (reset by note, short note, sentence target, differing years, statement loaded) |
| Marked correction in Settings | `features/settings/parts/AdjustmentList.tsx` (`params.date` with the section) |
| Legend point markers (circle, square) | `features/insights/charts/ChartLegend.tsx` |
| Texts | `renderer/i18n/*/balanceHistory.ts` |
| Demo balances | `shared/demo/demoSapBalances.ts` |
