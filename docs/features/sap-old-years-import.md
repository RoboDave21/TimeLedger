# Import of old years from SAP time statements

GFOS reaches back only 12 months. The monthly SAP time statements
("Zeitnachweisliste", see `sap-statement-check.md` for the format) reach back to
10/2017. This import reads many of them at once and fills the old years: clock
times, whole days absent, public holidays, the flextime chain and the vacation
account. Days that are already in TimeLedger are never changed, only compared.

This document describes the **logic** (`src/shared/importers/sapImport/`, pure
TypeScript, package P3a) and **the screen** (Import > SAP-Zeitnachweise, its storing
and undo step, package P3b; sketches in `docs/design/old-years-import/`, section 1).
The view "Prüfen > Gleitzeit und Urlaub" that compares over all years is described
in `flextime-vacation-history.md` (P4).

## The screen (Import > SAP-Zeitnachweise)

The tab sits right after "Zeiten aus GFOS" (both are times: GFOS for the last 12
months, the statements for the years before). It reads like the other import tabs:
files, then a preview, then one button.

1. **Entry card** "Alte Jahre aus SAP-Zeitnachweisen füllen": a short text,
   **Dateien auswählen…** (several `.txt` in the dialog), **Ganzen Ordner auswählen…**
   (every `.txt` file directly in that folder, not in subfolders) and dropping files
   on the card (up to 400 at once, `FILE_DROP_RULES.sapStatements`). Below the card a
   quiet line points to Prüfen for last month's statement. Files are read and parsed
   **in the main process** like the Check's single statement (`readSapStatementFile`);
   only the parsed statements cross to the screen, never the text, nothing is logged or
   stored. A file that cannot be read or holds no evaluation period (another text file
   in the folder) is only named ("... keine Zeitnachweise und bleiben weg: notes.txt");
   files beyond 400 at once - picked or in the folder - are not read and are listed in
   the problem list (`tooManyFiles`, "Mehr als 400 Dateien auf einmal."; batch field
   `tooMany`). Statements of the same name from different folders stay apart and are
   shown with their folder ("2024-01/Zeitnachweis.txt", `mergeReadFiles`);
   if no file is a statement, the card says so. In the browser preview
   (`npm run dev:web`) both buttons load fictitious statements of three old years
   (`demo/demoSapHistory.ts`).
2. **Preview** (planned on the current data with `planSapImport`, re-planned on every
   change):
   - the head "27 Zeitnachweise · Okt 2023 – Dez 2025" with **Dateien hinzufügen…**
     (more files into this preview; a file of the same name is read again) and
     **Andere Dateien auswählen**, and one lead sentence: days to fill, days already in TimeLedger that
     stay, and on how many percent of the days SAP calculates like the rules (whole
     percent, rounded down, so a differing day never shows 100 %);
   - the **year table** (read-only, tinted cells): year, the 12-month strip, days with
     times, whole days absent, already in TimeLedger (left out when no day is),
     skipped ("Februar fehlt · 4 vorläufige Tage"), and "Wie deine Regeln rechnen"
     ("alle gleich" / "2 Tage anders **zeigen**" - the list of those days with the short
     reason and the difference; for days already in TimeLedger "verglichen: 2 Tage
     anders **in Prüfen ansehen**"); a total row ("98 % gleich · 5 Tage anders").
     The **strip** has one square per month (12 places; months outside the statements
     stay empty so the years line up; "ab Okt" / "bis Okt" names the edges): solid =
     will be filled, half = partly in TimeLedger, outline = already in TimeLedger,
     diagonal = with provisional days (skipped), dashed = no statement. Each square has
     a tooltip ("Oktober 2023: wird gefüllt"); the legend below the table names the
     forms that occur;
   - a click on a year opens its **months**: the flextime step at the month boundary in
     words ("Auszahlung 10 h · Zurücksetzen auf 40 h -43,91 h", "Februar 2025 fehlt
     +7,52 h", "Nachberechnung laut SAP +7,02 h", "Keine Auszahlung"), in September
     "Urlaubsanspruch 192,50 h" (+ "12,00 h laut SAP"), and a missing month as one row
     "Kein Zeitnachweis - die Tage bleiben leer. Was SAP im Februar gerechnet hat, kommt
     als eine Korrektur „Februar 2025 fehlt“ in den März.";
   - **Was sonst passiert**: kinds of days (labels - a day with passive travel counts
     as a business-trip day, as the timesheet shows it -, whole days, holidays added /
     removed), flextime (new start against the old one, the payout amounts and months
     without payout written to Settings, corrections by reason, the junction
     correction), vacation (the year start change said plainly - "beginnt künftig am
     1. Sep statt am 1. Jän" -, carry-overs, extra credits "laut SAP", years with less,
     protected years with differences), skipped (provisional, warnings, unknown labels
     with their SAP text, days without a label, missing months, months in two files,
     files that are no statements);
   - **Dateien (27)** (closed with more than 8): name, month(s), problems per file and
     an X that removes the file from this import - re-planned without it, open years
     and the other files stay; the last one removed: the entry card;
   - **Probleme beim Einlesen** (`import-problems.md`): per file the parser's warnings
     (a warned day: "Tag übersprungen"), files that are no statements, the provisional
     days of a period, days with an unknown label or none, a month printed in two files
     (the print not used);
   - the footer "Ein Schritt - mit Strg+Z rückgängig. Tage, die schon in TimeLedger
     stehen, werden nie überschrieben." and **"<n> Tage übernehmen"**. When nothing
     would change (e.g. the same files again) the lead says so and there is no button;
     when no day is left to fill but other things change (SAP's monthly balances,
     settings), the button is "Übernehmen".
3. **Take over** (`importSapStatements`, `data/actions/sapImportActions.ts`): planned
   again on the current data and applied with `applySapImport` as **one undo step**
   "SAP-Zeitnachweise übernehmen" - days, holidays, flextime settings (start, payout
   rows, months without payout), corrections, vacation (year start, carry-overs,
   corrections) and `sapBalances.json`. A toast "532 Tage aus SAP-Zeitnachweisen
   übernommen" with Rückgängig; the preview turns into a short done state with
   "Oktober 2023 in der Stundenerfassung öffnen", "Gleitzeit und Urlaub prüfen" (opens
   Prüfen › Gleitzeit und Urlaub) and "Weitere Dateien auswählen". After undo the done state hides and the preview shows again (redo
   brings it back): it is shown while the written days (or, without days, SAP's
   balances) are current or in the undo history (`sapImportInEffect`).
4. **Prüfen** takes one statement. Several files dropped there get, after the "only
   one file" line, "Mehrere Monate oder alte Jahre? Unter Import › SAP-Zeitnachweise
   übernimmst du ganze Jahre auf einmal." and **Zum Import**, which opens the tab and
   reads the dropped files there (when they fit: `.txt`, at most 400).

Stored texts (correction notes "Zurücksetzen auf 40 h", "Februar 2025 fehlt",
"Nachberechnung laut SAP", "Angleich an bisherigen Startwert", vacation "laut SAP",
holiday "Feiertag laut SAP (Betr)") come from the dictionaries in the language shown
when taking over (`logic/sapImportText.ts` `sapImportTexts`).

## In plain language

1. **Collect.** Every file is parsed (in the main process); one print per evaluation
   period is kept - the same month in two files: the later print (same as
   `npm run analyze:sap`, `sapHistory/collect.ts`), with any balance it lacks or shows
   as 0,00 taken from the other print. A **late reprint** (printed more than 6 months
   after the month) shows "Resturlaub 0,00" because SAP does not reprint old vacation
   balances: that 0,00 is unknown, never 0, and the remaining vacation comes from the
   print made back then where the files have one (`sap-statement-check.md`, "Late
   reprints"). "Was sonst passiert › Urlaub" says it in one quiet line per print date
   ("Die Nachdrucke vom 27. Nov 2026 zeigen für 2016 – 2024 keinen Resturlaub – SAP
   druckt alte Urlaubsstände nicht nach. Die Werte kommen aus den damaligen
   Ausdrucken, wo vorhanden."), and the problem list names the print of back then
   with "Nur sein Resturlaub wird verwendet – der Nachdruck zeigt keinen." Months
   between the first and last statement without one are "missing".
2. **Days.** One result per statement day:
   - a date with any data in TimeLedger (times, absence, value, project hours, note)
     is **never changed**: it is compared like the SAP check does and counted "agrees"
     / "differs";
   - so is every date from TimeLedger's **own flextime period** on (the old flextime
     start date, when TimeLedger has anything from it on): filling a day there would
     change balances the owner already has;
   - planned days ("Vorläufige Einzelergebnisse") and days with a parser warning are
     skipped and listed;
   - an empty date gets SAP's stampings as clock times (kinds from the labels:
     business trip, passive travel, training, home office, doctor's visit, ...), or
     the whole day SAP shows: vacation, sick, flextime off, short-time work, a whole
     day of training (credited with its target); an unknown label SAP credits with
     its target becomes "other paid absence" **with SAP's label as the day's note**
     ("SAP: Präsenz-/Zivildienst" - known cut forms in full words: Präsenz-/Zivildienst,
     Absonderung Corona, Sonstige KV-Freistellung; others as SAP prints them, "SAP:
     Corona ohn"), one it does not credit is skipped and listed; public holidays
     (also with only their short name, "Neuj", and any day without stampings on a
     holiday of the calendar being compared that SAP credits, whatever its label)
     and free weekend days get nothing.
   - **SAP is binding for the past:** where TimeLedger's rules credit a stamped day
     differently from SAP (more than 0,01 h), the day keeps SAP's value exactly as
     "SAP-Wert übernehmen" stores it (`workedOverrideHc`, `workedOverrideSource:
     'sapStatement'`, `workedOverrideCoreTimeHc` when SAP's core-time violation is the
     reason). The preview lists these days with their reason (`rules/creditReason.ts`;
     when no rule variant fits, SAP's own cut from "Ist.o.pRZ").
3. **Public holidays** as SAP has them: per imported year the stored list (or, for a
   year without one, the list the rule generates - statutory holidays, 24 / 31 Dec
   per the switches in Settings) gets SAP's holidays it lacks on
   a day with a target (named by the caller from SAP's label; Easter Sunday or a
   holiday on a weekend changes nothing and is not added) and loses holidays SAP
   treats as working days (stampings, or a whole-day absence such as vacation, with a
   target) - but **never one of the 13 statutory Austrian holidays**, only the
   company days (24 / 31 Dec) or holidays the user added. The preview says why in
   "Arten der Tage": "Kein freier Tag laut SAP: 24. Dez 2019 – SAP zeigt dort einen
   Arbeitstag, deshalb fällt der Tag in diesem Jahr aus der Feiertagsliste.
   Gesetzliche Feiertage bleiben immer." A 24 / 31 Dec changed this way (removed, or
   added back while its switch is off) is remembered as that year's own setting
   "laut SAP" (`settings.companyDays.exceptions`, `fromSap`): Settings › Feiertage shows
   "2019: laut SAP Arbeitstag", and flipping a switch never undoes it. A day without stampings on a listed holiday
   whose label is unknown or a holiday name is that holiday (`withCalendarHolidays`),
   so it never becomes "other paid absence" and never removes the holiday. A year
   without a stored list is always written, so the imported days get their holidays.
   Only days before TimeLedger's own period are looked at.
4. **Flextime.** The start date moves to the first imported period, the start balance
   is that period's "GLZ-Saldo Vorperiode". Month by month TimeLedger's balance
   (imported and existing days, existing corrections, the payout) is followed; where
   SAP starts the next month differently, the gap is explained:
   - **monthly payouts** SAP made - printed as a transfer on a month end, or not
     printed (SAP's next start is lower) - become the Settings rows "monthly payout"
     with as few rows as possible (one per amount; an isolated odd amount between two
     equal ones counts as that amount, unless SAP printed it) and **months without
     payout** (a month in a run of payouts where SAP paid nothing; three or more in a
     row stop the payout with a 0 h row instead); a month the files cannot tell (a
     missing month, a reset, the last month) simply continues the current row;
   - SAP's next start is 40,00 h -> correction **"Zurücksetzen auf 40 h"** (also for
     a printed transfer after which the balance is 40,00 h);
   - months missing -> one correction **"<Monat> fehlt"** on the first day of the next
     month SAP has;
   - anything else -> correction **"Nachberechnung laut SAP"** on the first day of the
     month (only beyond 0,01 h; smaller rounding is carried on and settled later);
   - a correction **already stored on that first day** (a reset typed earlier) counts
     before the gap is measured, so it is never made a second time - and no opposite
     "Nachberechnung" follows a month later;
   - other printed transfers ("Umbuchung") become a correction with SAP's text,
     unless an existing correction of the same date and amount already holds it (as
     the check matches them, `payoutCheck.ts`).
   **Invariant:** every balance from the old flextime start date on stays exactly as
   it was. At that date one correction **"Angleich an bisherigen Startwert"** meets the
   old start balance when SAP's chain ends elsewhere (the preview names SAP's value
   there and the old one). The old payout rows and months without payout from that
   month on stay; the old payout of that month is restated as a row when the imported
   rows end with another amount. Old corrections dated before the old start date now
   count (they were ignored before); the next month boundary absorbs them.
5. **Vacation.** The vacation year starts as the user set it - the import never
   changes that by itself. SAP's figures show where SAP's vacation year starts: the
   month whose month end shows the remaining vacation clearly risen over the month
   before (more than half the yearly entitlement; most often over the years; the 1st
   of that month, `suggestedYearStart` in `vacationStart.ts`; for the owner 1
   September). When that differs from the setting, the preview says so in a note
   ("Bei SAP beginnt das Urlaubsjahr am 1. Sep – dort steigt der Resturlaub. Deine
   Einstellung bleibt, wie sie ist, außer du wählst diesen Beginn.") with the button
   **"Beginn am 1. Sep"**; only then the plan uses it and taking over changes the
   setting ("… beginnt künftig am …", button "1. Jän behalten" to go back;
   `vacationYearStart` of `SapImportOptions`, UI state `vacationYearStart`).
   The entitlement is the
   setting's, the same every year. Per imported vacation year the stored carry-over is
   set so that TimeLedger's remaining vacation at the year's first statement equals
   SAP's "Resturlaub" (stored per year, never derived from the year before). When
   SAP's rest at the end of August is in the files, the carry-over is that rest and
   anything SAP granted beyond the entitlement becomes one vacation correction
   **"laut SAP"** on 1 September; a year where SAP granted less is named in the
   preview. A vacation year that already has TimeLedger days or a stored carry-over is
   never changed: its month ends that differ from SAP are listed instead. A year the
   import sets stores its carry-over also when it is 0, so importing the same files
   again leaves it (and its "laut SAP" correction) alone.
6. **SAP's monthly balances** (flextime start and end, remaining vacation, print date)
   of every kept period - also of months already in TimeLedger - are stored in
   `sapBalances.json` (`SapMonthBalance`), so P4 can always compare. A later print
   wins over a stored one, also with a real 0,00; a balance it lacks (a late
   reprint's remaining vacation, null) keeps the other print's value
   (`vacationPrinted` names the print the remaining vacation comes from). A print
   without any day (cut off before its day table) never wins over a complete print
   of the month and is in the problem list (`noDayTable`); the problems of the kept
   print (unknown labels, planned days) stay in the list also when the month is in
   two prints.
7. **Importing the same files again changes nothing:** all their days exist then,
   the flextime start lies at the first statement (nothing older to chain), the
   vacation years have their carry-over, the balances are the same.

## Reading the flextime figures (for P4)

TimeLedger takes a monthly payout off at the month's **last day**. When SAP does not
print the payout, its "GLZ-Saldo akt. Periode" of that month is *before* the payout and
its next "GLZ-Saldo Vorperiode" *after* it. So TimeLedger's month-end balance after the
import equals SAP's **next start** (`FlexMonthStep.appEndHc` vs the next month's
`sapStartHc`), not necessarily SAP's printed end. Corrections for a month boundary are
dated on the first day of the new month.

## Decisions and limits

- **Days in TimeLedger's own period are only compared, never filled** - even empty
  ones - because the flextime invariant forbids changing those balances. A month
  added later (a file that was missing at the first import) lies inside the new
  flextime period then and is only compared; choose all files at once.
- The statement-only reason "frameCut" (SAP cut another amount outside the frame
  time, edge unknown) is shown in the preview but not stored with the day (it would
  need a new day field and its wording); such a day later says "Grund nicht
  erkennbar" in the Timesheet.
- Corrections of 0,01 h are not created; the exact junction correction settles any
  rounding left over.
- A transfer SAP prints is a payout when it is negative and dated in the month's
  last three days (as `analyze:sap` tells them apart).
- Correction notes and the names of added holidays come from the caller
  (`SapImportTexts`, from the dictionaries) - the shared logic holds no user text.

## API

```ts
planSapImport(data: AppData, files: SapStatementFile[], today: IsoDate,
              options?: { vacationYearStart?: MonthDay }): SapImportPlan
applySapImport(data, plan, texts: SapImportTexts, makeId?): AppData
cleanSapBalances(raw: unknown): SapBalancesDoc   // loading sapBalances.json
```

`SapImportPlan` holds `days` (one `DayOutcome` per statement day), `ruleDifferences`,
`holidays`, `flextime` (null when nothing older than TimeLedger's own period is
imported), `vacation`, `balances`, `missingMonths`, `duplicates` and `preview`
(`SapImportPreview`: per year and month the counts, rule differences, flextime step and
vacation year; totals; the settings changes).

## Where the code is

| What | Files |
| ---- | ----- |
| Plan, step by step | `importers/sapImport/plan.ts` |
| Statements collected, days by date with their transfers / core-time violation | `source.ts` (uses `sapHistory/collect.ts` `collectStatements`) |
| Days: compare or fill; one empty day | `days.ts`, `dayFill.ts` |
| Public holidays (incl. days on a calendar holiday, statutory holidays never removed, 24 / 31 Dec recorded "laut SAP") | `holidays.ts` |
| Flextime chain; SAP's figures (transfer kinds, balance at a date, payout per month); payout rows; junction and merged rows | `flextime.ts`, `flexSap.ts`, `payoutRows.ts`, `flexRows.ts` |
| Vacation years; SAP's vacation year start from its figures | `vacation.ts`, `vacationStart.ts` |
| SAP's monthly balances (from periods, merge, cleaning) | `sapBalances.ts`; type `types/sapBalances.ts` |
| Preview | `preview.ts`, `previewTypes.ts` |
| Apply | `apply.ts` |
| Types | `types.ts` |
| Tests (fictitious statements 2019-2020) | `plan.test.ts`, `flextime.test.ts`, `apply.test.ts`, `preview.test.ts`, `payoutRows.test.ts`, data `sapImportTestData.ts`; newer prints (short-name holidays, labels as notes, late reprints, company days) `reprints.test.ts` with `sapStatement/reprintFixture.ts`; one month in two prints (a newer 0,00, a cut-off print, problems kept) `twoPrints.test.ts`; what the import does not change by itself (a correction on the 1st, the vacation year start) `settingsKept.test.ts` |
| Reading many files / a folder in main; drop channel | `main/ipc/sapStatementsHandlers.ts` (+ test), `main/ipc/dropHandlers.ts`, preload `openDroppedSapStatements` |
| Store action (one undo step) | `renderer/data/actions/sapImportActions.ts` |
| Screen | `renderer/features/importer/sapImport/*` (flow, entry, preview, table, year rows, month strip, "what else", SAP's vacation year start `SapImportYearStart.tsx`, done), state `state/sapImportUi.ts`, commands `useSapImportCommands.ts`, Check hint `sap/ManyStatementsHint.tsx` |
| Screen logic (+ `sapImportLogic.test.ts`) | `logic/sapImportModel.ts` (strip, agreement, changes anything, in effect), `logic/sapImportText.ts` (cells, month step, stored notes), `logic/sapImportOther.ts` + `sapImportOtherParts.ts` ("Was sonst passiert") |
| Texts | `renderer/i18n/*/sapImport.ts` |
| Browser preview example (27 fictitious months 2023-2025 and a late reprint of Oct - Dec 2023 with short-name holidays) | `shared/demo/demoSapHistory.ts`, `demoHistoryDays.ts` (+ test) |
