# SAP history analysis (`npm run analyze:sap`)

A developer command, not part of the app: it reads a folder of monthly SAP time
statements ("Zeitnachweisliste", the same text files the Check screen reads - see
`sap-statement-check.md` for the format) and prints **aggregates only** to the
terminal. It prepares the import of old years (10/2017 on): which months are there,
how far TimeLedger's time rules agree with what SAP credited back then, and how
SAP's flextime and vacation balances developed. It writes nothing anywhere.

## Running it

```
npm run analyze:sap -- "<folder with statements>" ["<settings.json>"] [--months]
```

On Windows PowerShell, from the project folder:

```powershell
npm run analyze:sap -- "C:\path\to\statements" "C:\path\to\TimeLedger data\settings.json"
```

- Every `.txt` in the folder (not its subfolders) is read (UTF-8 with or without
  BOM, Windows-1252).
- `settings.json` (optional) is the data folder's settings file: its `timeRules` and
  `targetHcByWeekday` are used over the defaults; everything else in it is ignored.
  Without it the default rules run (frame 06:45-19:00, 30 min break Mon-Thu after
  6 h, break window 11:30-13:30).
- `--months`: the rule comparison per month instead of per year.
- npm prints the command line (with the folder path) before the output; to avoid
  that, run `node scripts/analyze/sapHistory.mts "<folder>" ...` directly or
  `npm run --silent analyze:sap -- ...`.
- It runs straight from the TypeScript sources: `scripts/analyze/sapHistory.mts`
  (run by Node, reads the files) loads `src/shared/importers/sapHistory/` through
  Vite's module runner (`runnerImport`, so the shared code with its imports works
  without a build). It is not part of `npm test`; its logic is tested by
  `src/shared/importers/sapHistory/history.test.ts` on fictitious files.

## Privacy

The output holds counts, hours, months, dates of transfers and SAP's balances.
It never holds a day's clock times, names, personnel numbers, file names or label
text (the only clock times are the rule settings in the first line). Files are
numbered in file-name order ("File 3").

## What it prints

1. **Rules used** (from the settings file or the defaults).
2. **Files**: per file its periods (from..to, print date, layout old / new, days,
   stamped days, provisional days) and its parser warnings by code.
3. **Coverage**: first and last month, months missing in between, the same period
   in several files (kept: the later print; same print: fewer provisional days, then
   the later file), months in more than one kept period, months whose kept print
   still has provisional days.
4. **TimeLedger rules vs SAP credited time** per year (or month). Every stamped,
   final day: its stampings become intervals as "Zeiten aus SAP übernehmen" does
   (`stampingIntervals`), TimeLedger credits them (`computeDay`: worked + credited
   absence intervals) and the result is compared with SAP's credited time
   (`Ist.Z.` / `Rahmz`), tolerance 0,01 h. Days with a parser warning (e.g. an
   overnight stamping) are skipped and counted. A differing day gets the **first**
   rule variant (in this order) under which TimeLedger credits exactly SAP's value:
   1. core-time deduction: SAP's core-time violation of that day equals the gap;
   2. cut after the frame end: no end cut;
   3. cut before the frame start: no start cut;
   4. break deduction: no break rule / the full missing break without the 6 h limit /
      every gap counted as a break;
   5. cut after the frame end: the frame end moved later (up to 4 h) or - only on a
      day stamped beyond the end or within 30 minutes of it - earlier (up to 2 h);
   6. the same for the frame start;
   7. break deduction once more: no gap counted as a break (a short break ignored);
   8. otherwise "other" (with how many of them carry a business-trip / travel /
      training label).
   Per reason: days and hours where SAP credited more and where it credited less.
   Then three checks of the owner's questions:
   - **stamped after the frame end** (TimeLedger cut something after it): SAP cut
     nothing (= TimeLedger without the end cut) / the same / more / other;
   - the same **before the frame start**;
   - **through the break window with a short break** (stamped from before to after
     the window, less than the minimum break, no frame cut that day): same / SAP
     deducted more / SAP deducted less (days and hours).
5. **Flextime chain** (SAP's own balances): per month its start, end, transfers and
   the step to the next month's start. A transfer is a **reset to 40** when the
   balance right after it (SAP's start + the day changes up to that date + transfers
   without a day line) is 40,00 h, a **monthly payout** when it is negative and
   dated in the month's last three days, else **other**. The step to the next month
   is "continues" (no gap), "reset to 40" (the next start is 40,00 h) or "other";
   "own chain off" names a month whose days and transfers do not add up to its end
   balance. Only months with a transfer, a gap or a step are listed.
6. **Remaining vacation** at each month end (SAP's `Resturlaub`) and the rises (new
   entitlement) with their month. A late reprint's "Resturlaub 0,00" is unknown (no
   value), and a month in several prints takes it from the print that has one
   (`sap-statement-check.md`, "Late reprints").
7. **Short-time work**: the "KUA Kurzarbeit" start, short-time days and "KUA STD."
   per month; per year the days with a business-trip / passive-travel / training
   label and the short-time days.

Fictitious sample (from the test files):

```
2020: 8 stamped days, 1 skipped (parser warning), 2 of 7 agree, 5 differ
  break deduction: SAP more 1 days / 0.50 h, SAP less 0 days / 0.00 h
  cut after the frame end: SAP more 0 days / 0.00 h, SAP less 1 days / 0.50 h
  stamped after the frame end: 1 days - SAP cut nothing 0, same as TimeLedger 0, SAP cut more 1, other 0
  2020-06: start 0.75, end 40.00; transfers 2020-06-30 39.75 -> 40.00 (resetTo40); next month not in the files
```

## Limits

- The reason is a guess by matching figures: a day where two rules differ at once
  stays "other", and a wrong rule can match by chance (that is why moving a frame
  edge inwards counts only on days stamped near it).
- Holidays are not known to the command; they do not change credited time, so the
  comparison does not need them.
- Business trips, passive travel and training are compared like office time; SAP
  may have credited them differently (they then show under "other").

## Where the code is

| What | Files |
| ---- | ----- |
| Command (reads the folder, prints) | `scripts/analyze/sapHistory.mts` |
| Files -> periods, later print, coverage (`collectStatements` does the same for parsed statements: the import of old years, `sap-old-years-import.md`) | `src/shared/importers/sapHistory/collect.ts` |
| One day: rules, reason (the reason search itself is shared with the app: `src/shared/rules/creditReason.ts`, see `time-rules.md` "Days with SAP's value") | `dayRules.ts` |
| Per year / month | `ruleStats.ts` |
| Flextime chain, vacation, short-time work, labels | `balances.ts` |
| Settings, the whole run | `analyze.ts` |
| Text output | `reportText.ts`, `reportBalances.ts`, `reportFormat.ts` |
| Types | `types.ts` |
| Tests | `history.test.ts` with `historyTestData.ts` (and the parser fixtures `oldStatementFixture.ts`) |
