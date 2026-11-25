# Import of old years from SAP time statements

GFOS reaches back only 12 months. The monthly SAP time statements
("Zeitnachweisliste", see `sap-statement-check.md` for the format) reach back to
10/2017. This import reads many of them at once and fills the old years: clock
times, whole days absent, public holidays, the flextime chain and the vacation
account. Days that are already in TimeLedger are never changed, only compared.

This document describes the **logic** (`src/shared/importers/sapImport/`, pure
TypeScript, package P3a). The screen (Import > SAP-Zeitnachweise, sketches in
`docs/design/old-years-import/`), storing and the undo step are added by P3b; the view
"Prüfen > Gleitzeit und Urlaub" by P4.

## In plain language

1. **Collect.** Every file is parsed (in the main process); one print per evaluation
   period is kept - the same month in two files: the later print (same as
   `npm run analyze:sap`, `sapHistory/collect.ts`). Months between the first and last
   statement without one are "missing".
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
     its target becomes "other paid absence", one it does not credit is skipped and
     listed; public holidays and free weekend days get nothing.
   - **SAP is binding for the past:** where TimeLedger's rules credit a stamped day
     differently from SAP (more than 0,01 h), the day keeps SAP's value exactly as
     "SAP-Wert übernehmen" stores it (`workedOverrideHc`, `workedOverrideSource:
     'sapStatement'`, `workedOverrideCoreTimeHc` when SAP's core-time violation is the
     reason). The preview lists these days with their reason (`rules/creditReason.ts`;
     when no rule variant fits, SAP's own cut from "Ist.o.pRZ").
3. **Public holidays** as SAP has them: per imported year the stored list (or the
   built-in Austrian calendar for a year without one) gets SAP's holidays it lacks
   (named by the caller from SAP's label) and loses holidays SAP treats as working
   days. A year without a stored list is always written, so the imported days get
   their holidays. Only days before TimeLedger's own period are looked at.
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
5. **Vacation.** SAP grants the entitlement on 1 September: the plan proposes that
   vacation year start when the setting says otherwise. The entitlement is the
   setting's, the same every year. Per imported vacation year the stored carry-over is
   set so that TimeLedger's remaining vacation at the year's first statement equals
   SAP's "Resturlaub" (stored per year, never derived from the year before). When
   SAP's rest at the end of August is in the files, the carry-over is that rest and
   anything SAP granted beyond the entitlement becomes one vacation correction
   **"laut SAP"** on 1 September; a year where SAP granted less is named in the
   preview. A vacation year that already has TimeLedger days or a stored carry-over is
   never changed: its month ends that differ from SAP are listed instead.
6. **SAP's monthly balances** (flextime start and end, remaining vacation, print date)
   of every kept period - also of months already in TimeLedger - are stored in
   `sapBalances.json` (`SapMonthBalance`), so P4 can always compare. A later print
   wins over a stored one.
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
planSapImport(data: AppData, files: SapStatementFile[], today: IsoDate): SapImportPlan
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
| Public holidays | `holidays.ts` |
| Flextime chain; SAP's figures (transfer kinds, balance at a date, payout per month); payout rows; junction and merged rows | `flextime.ts`, `flexSap.ts`, `payoutRows.ts`, `flexRows.ts` |
| Vacation years | `vacation.ts` |
| SAP's monthly balances (from periods, merge, cleaning) | `sapBalances.ts`; type `types/sapBalances.ts` |
| Preview | `preview.ts`, `previewTypes.ts` |
| Apply | `apply.ts` |
| Types | `types.ts` |
| Tests (fictitious statements 2019-2020) | `plan.test.ts`, `flextime.test.ts`, `apply.test.ts`, `preview.test.ts`, `payoutRows.test.ts`, data `sapImportTestData.ts` |
