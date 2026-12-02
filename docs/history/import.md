# Import - decision history

## 2026-11-14 - Import screen: GFOS paste and old Excel workbook

- **Two tabs, GFOS first.** GFOS is pasted every week, the workbook once; tabs keep
  each flow full width and calm. Backup restore stays in Settings > Data (one quiet
  link here).
- **Ctrl+V on the whole screen** pastes (not inside a text field). The text field is
  a fallback when the clipboard cannot be read, and opens by itself then.
- **Days with an interval ending before it starts are shown but cannot be written**
  ("End before start"): `applyDayEntries` refuses such intervals, and writing the
  other days must not fail because of one. Considered: dropping the bad interval
  silently - rejected, it would hide a wrong day.
- **Changed days are ticked by default**, like new ones (the task asked for it): the
  amber badge, struck-through stored times and a tooltip make the overwrite obvious.
- **Selected rows are not highlighted** (only the tick box): with everything ticked by
  default, the accent background made the whole table accent-coloured.
- **After writing**, a success note with "Open in Timesheet" stays above the paste
  zone (the toast has room for only one action, which is Undo).
- **Holiday years** of imported dates are generated before writing
  (`ensureHolidayYears`, not an undo step), so target hours of new years are right
  and the workbook's holidays are added to the built-in ones instead of replacing
  them.

## 2026-11-14 - Old workbook: planning rules

- **Warnings and read errors are codes**, not English text: warnings are structured
  (`LegacyImportWarning`), read errors travel as `TimeLedgerLegacyError:<code>` in
  the IPC error message (`@shared/importers` legacyError). Same for GFOS skip reasons.
- **A deleted built-in category is created again** for workbook projects of that
  category (and the preview says so). Considered: putting them into "Other" or the
  first category - rejected, development projects in "Cost center" would be wrong and
  hard to notice.
- **"In the workbook" figures are of the whole file**, not only of the days that will
  be written, so the owner can compare them with the workbook's own sums.
- **Flextime start is offered ticked only when the start balance is 0** ("not set
  yet"); otherwise the current value is shown next to it.
- **New project ids are assigned on apply**: the preview plans with throwaway ids and
  the action plans again on the current data, so preview and result agree.
- **Project matching is exact first, and code-only / name-only only when
  unambiguous.** The first version matched by code within the category before
  looking at the name. Found with the real workbook: cost center items all carry the
  cost center as code, so they were merged into one project (49 instead of 52
  projects) and hours would have landed on the wrong item.
- **A project moved to another category in the app is found again** (same name and
  code anywhere). Without it, importing again created the moved project a second time.
- **Formula markers on public holidays** arrive from exceljs as an invalid `Date`
  (text result in a time-formatted cell). They are treated as a marker without
  anything to import, not as an unreadable time: the real workbook gave twelve
  false warnings otherwise.
- **Times from exceljs** are read with `getUTC...` and rounded to the minute; numbers
  0..1 are day fractions, numbers from 18264 (1950) on in a date column are serial
  dates. Nothing of type `Date` leaves `src/main/legacy/cellValue.ts`.

## 2026-11-14 - The "written" note follows undo

The green note after an import stayed after undo and even after "Load demo data". It
now keeps the `days` object the import wrote and shows only while that object is the
current data or one of the undo steps before it (`logic/appliedNote.ts`). Undo moves
it to the redo side and replacing all data clears the history, so the note hides;
redo brings it back. `days` (not the whole data object) is compared because the only
changes made without an undo step - generating holiday years - patch every snapshot
and would otherwise hide the note too; they never touch `days`.

Other fixes from the same test:
- The GFOS note lists up to three written days ("9 Nov, 17 Nov, 19 Nov 2026"), more
  are counted ("12 days within 2 - 19 Nov 2026"); "9 - 19 Nov" suggested days that
  were not written.
- The Excel note's range is now first to last day actually written (before: the
  workbook's whole period, also when existing days were kept). Without any written
  day there is no note.
- "Public holidays: 1 added" in the preview became "1 new", like the other lines.
- "End before start" in the GFOS preview is amber (warning), not red: broken clock
  times are warnings everywhere; red is reserved for over-assignment.

## 2026-11-14 - Cross-check of the SAP time statement

The owner: "At the end of the month I get a listing, a text file, of how my hours
really are in SAP. There I see the stampings and how much time was credited. I need
a cross-check that runs over it: I upload the text file and the tool simply tells
me: on these days the system gave you less time than your tool would have credited,
or the other way round." The manual day-panel field "the time system credited
something different" was removed the same day; this check is now the place where
`workedOverrideHc` is set ("SAP-Wert übernehmen").

Decisions:
- **A third Import tab, not a screen of its own:** like its siblings it reads a
  source, shows what differs and writes only on a click.
- **Parsed in the main process; only the parsed result crosses IPC.** The raw text
  carries name, personnel number and cost center; the parser never reads the page
  header beyond "Auswertungszeitraum", and pasted text is dropped once checked.
- **Numbers by column position, not by count:** a vacation day leaves "Ist.o.pRZ"
  empty, so counting tokens would put "Glz" into the wrong column. The nearest header
  edge (at most 4 characters off) decides; the order is the fallback. The week totals
  are a self-check that warns when the columns were misread.
- **Credited time = Worked + credited absences**, and SAP's target is taken off its
  credit on a public holiday (SAP credits 8,50 against a target of 8,50, the app has
  target 0). "Ist.o.pRZ" is not used: its meaning is not confirmed.
- **Flextime per day without the transfers of that day:** SAP's "Glz" includes them;
  transfers are matched with flextime corrections separately. A flextime difference
  is listed only beyond what the credited difference explains, so one cause gives
  one sentence.
- **Remaining vacation at the period end** counts vacation days only up to that end
  (SAP's Resturlaub cannot know later planned days); assumed to be hours.
- **Fixed rows stay, struck through ("Stimmt jetzt"),** with the differences found
  when the statement was loaded; the comparison always runs on the current data, so
  undo and redo just work.
- **Days outside are named, not listed:** statement days before the first stored
  day, app days before / after the statement's listed days (a paste cut short), and
  periods without stored days each get one quiet line.
- **"SAP-Wert übernehmen" only on days with stampings** (a whole day with an unknown
  label could be any absence) and never negative; project hours stay, so a lower
  value can make the day over-assigned - the tooltip says so.
- The day panel hides the stamping lines (clocked, break, credited by the rules) on
  a day without clock times.

## 2026-11-14 - SAP check: monthly payout, start value, week totals with weekend transfers

- **Covered transfers:** a month-end transfer of minus that month's payout is
  covered by the payout setting and shown calmly. If the owner had already taken it
  over as a correction, the setting and the correction both count: the row says
  "Doppelt gezählt" and offers to delete the correction (the setting wins, because
  it keeps working for future months).
- **Missing payout:** when the setting deducts at a month end and SAP booked
  nothing, the fix adds a correction of +payout on that date for that month only
  (the setting is not changed - normally the payout happens every month). The row
  says SAP may still book it later; then the owner deletes the correction again.
  A correction of +payout on that date marks the row as cancelled.
- **"Als Startwert übernehmen"** is offered in the balances block when the balance
  before the period differs or the app keeps none yet; it sets the flextime start
  date to the period start and the start balance to SAP's "GLZ-Saldo Vorperiode",
  after a confirm because days before then stop counting. This is how the owner
  aligns his balance with SAP.
- **Week totals:** SAP's "Wochensumme" flextime total includes transfers dated on a
  day without a day line (a payout on a Saturday month end), which gave a false
  "week total does not match" warning. Transfers come after the day table, so the
  week totals are now checked after the whole statement is read, adding the week's
  transfers that have no day line.

## 2026-11-14 - SAP check: "Übertrag anpassen"

With the vacation year start set, a remaining difference in "Resturlaub am Ende" is
usually the carry-over (SAP's includes HR decisions). "Übertrag anpassen" changes
the carry-over of the vacation year containing the period end by SAP - TimeLedger,
the same "take SAP's value as start value" idea as the flextime start value. It
asks first and names the vacation year start, because a wrong start (still
1 January) also shows up as a vacation difference and should be fixed in Settings
rather than hidden in the carry-over. A needed carry-over beyond ±999 h is not
offered (it points to a wrong entitlement or start). The browser preview's example
statement now has a remaining vacation 8,50 h higher than the demo data, so the
button can be tried.

## 2026-11-14 - SAP check: kind-only days and "Ist.o.pRZ"

Running the owner's real statement showed many days that differ only because SAP
labels an interval "Homeoffice" where TimeLedger has office (or the other way
round): same times, same credited time. Listing each as a full "Abweichung" with
"Zeiten aus SAP übernehmen" buried the real differences.
- **Kind-only = every difference of the day is an interval-kind difference.** The
  rule is about the figures, not about which kinds: if the credited time or the
  flextime change differed, those would be differences too. So a doctor's visit
  against office (credited the same on both sides) is grouped, while flextime
  against office / home office never is (a flextime interval is not credited, so
  the credited time differs). The summary says "nur Büro/Homeoffice anders" when all
  grouped differences are office/home office, otherwise "nur die Art eines
  Zeitraums anders".
- **"Arten aus SAP übernehmen" changes only the kind** of the intervals with the
  same start and end; it does not rewrite the intervals like "take times", so
  notes on intervals stay. One undo step for the whole group; the days then count
  as "behoben". A day with a kind difference and anything else keeps "take times".
- **"Ist.o.pRZ" = worked time without the frame cut and without credited
  absences** (checked by the planning chat on the real statement). SAP's cut of a
  day is therefore Ist.o.pRZ - (Ist.Z. - doctor's visit stampings). It is compared
  with TimeLedger's uncredited time in a last row of the balances table ("Gestrichene
  Zeit (außerhalb der Rahmenzeit)" - the glossary word for uncredited time rather
  than a new phrase) and, on a day whose credited time differs, as one sentence when
  the cut explains the gap. Days with a taken-over value are left out on both sides,
  as in the uncredited-time list; otherwise every "SAP-Wert übernehmen" would leave a
  permanent difference in that row. SAP rounds its two figures separately (a 5 min
  cut shows as 0,09 h), so the period allows 0,01 h per day with a cut. The row is
  information only and does not affect "everything agrees". The parsed field was
  renamed `creditedAltHc` -> `workedUncutHc`.

## 2026-11-14 - SAP stampings "Urlaub" / "Krank..." are interval kinds

A stamping labelled "Urlaub" or "Krank..." (part of a day with clock times) now
reads as the interval kinds `vacation` / `sick` (before: unknown label, kind not
compared). Whole days without stampings stay whole-day absences. SAP's frame cut
subtracts these stampings like doctor's visits ("Ist.o.pRZ" holds no credited
absences). "Take times / kinds from SAP" removes a part-day vacation / sick absence
in hours when the stampings now hold it as clock time, so the day never counts it
twice. GFOS paste import is unchanged: no GFOS label for part-day vacation or sick
leave is known, and the keyword fallback searches the whole line, where "Urlaub" or
"Krank" could appear in a note - so they still read as office.

## 2026-11-23 - "Abwesenheit aus SAP übernehmen"

People starting from GFOS data get vacation, sick and flextime days as empty days
(GFOS only has clock times); SAP's statement knows what they were. The check now
offers "Take absence from SAP" (and "Take all absences" from two days on).
Decisions:
- **Only on days without clock times.** A day with intervals keeps the existing
  "SAP has no clock times" row and "open the day", so recorded work is never
  replaced by one click.
- **SAP wins over another absence.** A different whole-day absence or a part-day
  absence (hours) in TimeLedger is replaced: SAP is the booked truth, and the
  existing kind-difference row already shows both sides before the click.
- **Unknown labels -> "other absence", carefully.** Before, an unknown whole-day
  label (e.g. "Dienstreis") was never compared and an empty TimeLedger day could
  only be opened. Now it becomes other paid absence, but only when TimeLedger has
  no absence at all and SAP credits exactly its target - so an unpaid or partly
  credited label is never turned into a paid absence. Holidays are not taken (the
  holiday list is the place for those).
- **A taken-over worked value is dropped**, project hours and the note stay (the
  brief asked to keep them; a whole-day absence with a worked override would credit
  work on top of the absence and never agree with SAP).
- The store action skips a day that has clock times by now, as a second guard.
- The demo statement mirrors the demo data, so it shows no such day; the row was
  checked in the preview by removing the demo's flextime day first. The bulk button
  is covered by tests only.
- The comparison test data moved from `compare.test.ts` to `compareTestData.ts` so
  the new `absenceFix.test.ts` can share it (`compare.test.ts` was over 400 lines).

## 2026-11-23 - Import and Check split, project list import

The owner wanted "fill the ledger" apart from "check" (sketches s1, s2 in
`docs/design/import-and-subpositions/`). Decisions:
- **Check is its own screen** ("Prüfen", sidebar after Import, Ctrl+6; Settings moved
  to Ctrl+7). The SAP check works exactly as before; its code stays in
  `features/importer/` (shared state, commands and styles), the screen is just
  `CheckView.tsx`. The day links' "Back to the SAP check" now leads to Check.
- **No "SAP bookings" tab yet.** It comes with package (d); a tab with "coming soon"
  would be a dead end for the owner. Import tabs: GFOS, Project list, Old Excel workbook.
- The Import screen remembers its tab for Back / Forward (`params.section`, like
  Settings), so a link can open a tab; Projects' empty state "Go to Import" opens the
  project list.
- **Project list, duplicates:** one project per number (with and without "M"). Same
  name -> just listed. Another name -> the project keeps the first name, the other
  names go into its notes (the sketch said "both created", the brief proposed notes:
  two projects with one receiver would book the same PSP element twice and show the
  duplicate hint in Projects). A trailing "- Kopie" / "- Copy" counts as the same name.
- **Existing projects are never changed**, not even their notes, also when the list
  has another name for them.
- **Placeholders vs. wrong length:** `0xx` / `XXX` say "no project number", too few
  digits "number incomplete", too many "number too long" - the owner sees what to fix
  in his list. An offer line with only one number is "incomplete".
- **Categories:** preselected per kind from where most of the owner's AG / AF projects
  already are, else the built-in Offers / Execution category. Only kinds that get new
  projects show a picker.
- **Files are decoded in main** (`pickTextFiles`, several at once) with the shared
  `decodeTextBytes`: UTF-16 LE/BE with BOM, UTF-16 without BOM by its zero bytes,
  UTF-8, Windows-1252. The preview never sees bytes.
- Taking over is planned again on the current data at click time (like the Excel
  import), so the preview and the result cannot differ.

## 2026-11-23 - SAP bookings import (Import > SAP-Buchungen)

- **Period always asked, prefilled.** SAP's list has no dates; the file name and the
  free booking text are only hints ("please check"). Nothing recognised = nothing can
  be taken over until chosen. Month <-> week switching uses the Thursday rule, like
  the booking labels.
- **"The period"** for Replace: a month = its days and the week parts starting in it
  (the other month's part of a split week stays - it belongs to that month); a week
  = Monday-Sunday and its one or two parts. Two files sharing a day block the
  take-over instead of silently replacing each other.
- **Replace is the default** (owner: SAP wins) and removes the hours of all projects
  in the period, also projects SAP does not mention - otherwise the week would hold
  more than SAP booked. Keep adds on top and shows the over-assignment it causes.
- **Spread by worked hours, largest remainder per row** (ties to the earlier part).
  Each row is exact to its SAP total; column sums may differ from an exact
  proportion by a few hundredths, which is fine (no hour is lost). Zero-Ist period:
  target hours, else days - said in the table header.
- **Negative hours** (correction lines) are netted per receiver; a receiver that adds
  up to 0 or less is listed, not entered (stored hours are never negative).
- **Receiver spelling:** the newest file wins (owner), but a project with hours after
  the file's period keeps its spelling - those hours were booked with it. Otherwise
  importing an old file after a new one would turn `AG` back into `MAG`.
- **Projects sharing a receiver** (cost-center items): the booking text decides (the
  SAP Booking screen appends the project name for such categories), else the first
  active project.
- **Unknown receivers default to "Create project"** (no hour gets lost unless the
  user skips), named by the receiver until a name is typed; grouped per project
  number, so two endings of one new AF project create one project.
- **Booked marking** writes one record per file; with Replace a separate correcting
  record takes back what was booked before in the period (instead of editing old
  records): booked = SAP exactly, and taking back the old record takes the
  correction back too (`dependentCorrections`).
- **The file dialog's "Text" filter also shows `.xls`**: SAP saves the same text with
  that extension (also visible when picking project lists - harmless).

## 2026-11-25 - Drag and drop on Import and Check

- **The entry card is the drop area**, not the whole screen: the owner sees where the
  file goes, and a screen with a preview open (several cards) has no doubt about
  which one is meant. While a file is dragged anywhere over the window, the card
  already shows "Datei hier ablegen", so the target is obvious before the mouse is on
  it. Dropping beside it does nothing (the window refuses the file).
- **Only the entry card**: once a preview or result is shown there is no drop area;
  "choose other file" starts again. Considered: dropping onto a preview to replace it
  - more surprising than useful for imports done once a month.
- **A wrong type or too many files is checked before anything is read** and gets one
  quiet line below the card (not a toast, not a red banner): nothing happened, so
  nothing alarming is shown. The same endings as the dialogs' default filter; the
  SAP statement takes `.txt` only (the dialog also offers "all files" - a statement
  under another name can still be opened there).
- **Same privacy path as the dialog:** the preload turns the dropped `File` into its
  path (`webUtils.getPathForFile`, Electron's way since `File.path` was removed);
  only the path crosses to main, which checks it again (absolute, ending, count) and
  uses the very reader the dialog uses. The renderer never reads the bytes in the
  desktop app. Dropped files go over their own channels (`DROP_CHANNELS`), not
  `API_METHODS`, because the preload has to translate the arguments first.
- **Two locks against a dropped file opening in the window:** the screen refuses a
  file drag outside a drop area (and shows the "no drop" cursor), and main refuses
  any navigation away from the app's page (`will-navigate`).
- **Browser preview:** reads the dropped file and parses it like main (statement,
  text lists); a dropped workbook gives the fictitious example there, because the
  workbook reader (exceljs) runs in main only.
- **GFOS takes no file**: it is pasted from the web page; nothing to drop.


## 2026-11-25 - Old SAP time statements (2017-2025) and the history analysis

Findings from running the parser over the owner's real statements (done by the
planning chat; the files never enter the repo), described here with made-up values:

- **The period line had a dash up to 10/2025** (`01.10.2025 - 31.10.2025`): most old
  files gave no period at all. Both forms are read now.
- **Old column layout** (up to about 03/2019, and in every "Vorläufige
  Einzelergebnisse" section): `Rahmz` instead of `Ist.Z.`, no `Ist.o.pRZ`. `Rahmz` is
  read as the credited time; the period remembers its layout (`old` / `new`), so the
  analysis can show which files are which.
- **Provisional days are kept, flagged, not dropped**: `provisional: true` on every day
  after "Vorläufige Einzelergebnisse". Dropping them would hide that a month was
  printed early; keeping them unflagged would compare and later import planned days.
  The check skips them, their week totals are not checked (SAP's total also holds the
  final days of the week, so it can never match the planned days alone). Once that
  title appears, the rest of the period counts as provisional (a page break there is
  not known to switch back).
- **Short-time work is its own whole-day kind** (`shortTime`), not a holiday: both
  print "... MA nicht anwesend". Two signals: a weekday abbreviation first vs a
  holiday abbreviation glued on, and nothing credited vs the target credited. The
  figures win when they are clear (they are what SAP booked); the label decides
  otherwise. TimeLedger has no short-time kind, so the check does not compare it as a
  kind of day. The `KUA` line of "Zeitumbuchungen" is a status with an open end date
  (31.12.9999), not hours moved: kept as `shortTimeSince` instead of a transfer, which
  would otherwise show as a 1,00 h transfer TimeLedger lacks.
- **Labels as information, not interval kinds** (`labelKind` / `labelKinds`: business
  trip, passive travel, training): this round only counts them; how they become
  TimeLedger data is decided with the import sketches.
- **The print date is read from the header** (`gedruckt am`): only the date, so the
  analysis can keep the later of two prints of a month. The header's other lines are
  still never looked at.
- **The analysis is a developer command, not a screen** (`npm run analyze:sap`): the
  planning chat runs it on the real folder and reads only aggregates. It runs the
  shared TypeScript through Vite's module runner (`runnerImport`) - no new package, no
  build step, nothing written. Files are numbered instead of named (a file name could
  hold the name or personnel number). The reason of a differing day is found by
  trying rule variants and taking the first that makes the figures agree; moving a
  frame edge inwards ("SAP cut more") counts only on days stamped beyond the edge or
  within 30 minutes of it, otherwise every day SAP credits less would look like a
  frame cut.

## 2026-11-25 - SAP check: the reason instead of the frame-cut sentence

A credited difference on a day whose clock times agree now gets one quieter second
sentence "Grund: …" from the shared reason search (`rules/creditReason.ts`), the same
words as the Timesheet ("Grund: SAP hat nach 19:00 nicht gestrichen - deine Regeln
streichen 24 min"). It replaces the former "Außerhalb der Rahmenzeit streicht SAP …,
TimeLedger …" so a row has one clear explanation. That sentence was knowledge from
SAP's own column ("Ist.o.pRZ"), which the rule variants do not have; so when no
variant fits, SAP's cut is still the reason when it accounts for the gap ("SAP hat
außerhalb der Rahmenzeit 0,25 h gestrichen, die Regeln 0,00 h"), only the edge is not
known. That reason is not stored with a taken value (only the core-time hours are,
see `docs/history/time-rules.md`), so such a day later says "der Grund ist nicht
erkennbar" in the Timesheet. Days whose clock times differ get no reason: their
times explain the gap. The hint "Mehrere Monate oder alte Jahre? …" for several
dropped statements waits for the import tab (P3).

## 2026-11-25 - Import of old years from SAP statements: the logic (P3a)

`src/shared/importers/sapImport/` plans and applies the import; the screen follows (P3b).
Choices that are not obvious:

- **TimeLedger's own period is only compared, never filled.** The owner asked that every
  flextime balance from the old start date on stays exactly as it was. Filling even an
  empty day there (a flextime day off, a stamped day) would change those balances, so
  every statement day from the old flextime start date on is compared, not written.
  The protected date is the old start date only when TimeLedger has a day or a
  flextime correction from it on; a fresh installation takes SAP's chain as it is.
  Consequence: a month imported later inside the new flextime period is only compared.
- **One junction correction** ("Angleich an bisherigen Startwert") dated on the old
  start date settles SAP's chain against the old start balance exactly (any rounding
  included); month-boundary corrections are made only beyond 0,01 h.
- **Payouts from SAP's steps.** In the owner's files SAP mostly does not print the
  payout; the next month just starts lower. So the payout of a month is SAP's step to
  the next start (or the printed month-end transfers); unknown months continue the
  current row; an isolated odd amount between equal ones is smoothed into the row
  (the rest becomes a recalculation) unless SAP printed it; three months without
  payout in a row stop the row (0 h) instead of three skips. A reset month keeps the
  row's payout; the reset correction takes the rest.
- **Boundary corrections on the first day of the new month**, like the "<Monat> fehlt"
  correction, so a month row reads start + days + corrections - payout = end.
- **Vacation:** the carry-over of a year is SAP's rest at the end of August when that
  month is in the files (then a credit beyond the entitlement is the "laut SAP"
  correction); otherwise it is whatever makes the year's first statement agree.
- **Texts come from the caller** (`SapImportTexts`): correction notes and added holiday
  names are stored user-visible text, so the dictionaries provide them.
- **The statement-only "frameCut" reason is not stored** with a day (no new day field
  for it); the preview still shows it.
- `sapHistory/collect.ts` got `collectStatements` (parsed statements, as main sends
  them); `collectFiles` now parses and calls it, so `npm run analyze:sap` prints the
  same.

## 2026-11-25 - Import of old years: the screen (P3b)

- **Folder and many files are read in main**, one file after the other, with the
  Check's reader (`readSapStatementFile`). A file that cannot be read or holds no
  evaluation period does not stop the batch; it is only named in the preview (a
  folder may hold other text files). The folder pick reads the `.txt` files directly
  in it, not subfolders (the owner keeps one folder of statements). At most 400 files
  (some 110 for nine years); a folder with more names the rest as left out.
- **Drop limit per place** (`FileDropRule.max`): the import of old years takes 400,
  the other places keep 20. The "too many" line now names the limit where several
  files fit ("höchstens 20 Dateien") - it said "only one file" before, which was wrong
  for those places.
- **Check -> Import with the files.** The sketch shows a hint with "Zum Import"; the
  button also takes the dropped files along (they are read there), so the owner does
  not drop them twice.
- **The percentage is rounded down** to whole percent (design rule: whole numbers),
  so a single differing day never shows "100 %". The sketch had "99,3 %".
- **The "Schon in TimeLedger" column is left out when no day is** in TimeLedger (a
  column of dashes says nothing, and the table then fits 1024 px without scrolling).
  "ab Okt" / "bis Okt" sit in the strip's empty places for the same reason.
- **Strip forms:** a month with provisional days is drawn as such even when its other
  days are filled (the skip is what needs attention); a month partly in TimeLedger
  ("mixed") got its own half-filled form; the legend lists only the forms that occur.
- **Month rows show the flextime step in the "Monate" column** instead of an extra
  column "Gleitzeit am Monatswechsel" (eight columns do not fit 1024 px).
- **Done state while in effect, preview after undo.** The done state is shown while
  the written days (without days: SAP's balances) are current or in the undo history,
  like the other import notes; after undo the preview of the same files shows again.
- **Nothing to change -> no button.** "Nothing" is checked on the plan (no day to fill,
  no flextime plan, no vacation change, no holiday change, SAP's balances already
  stored), so importing the same files again offers nothing. When only SAP's balances
  or settings would change, the button says "Übernehmen".
- **Stored notes in the language shown** when taking over (like the other notes the
  app writes), from `logic/sapImportText.ts`; a holiday SAP adds keeps SAP's short
  label: "Feiertag laut SAP (Betr)".
- **Browser example** (`demo/demoSapHistory.ts`): 27 fictitious months before the demo
  data's own flextime period, written with the statement writer and read back by the
  parser (the writer learned "Vorläufige Einzelergebnisse"). Payouts 5 h then 10 h,
  one month without payout, a missing month, a reset to 40 h, one month printed twice,
  one month only printed early, long evenings SAP credited past 19:00, short-time work,
  12 h extra vacation in one September.

## 2026-11-25 - SAP bookings of old years (P5)

The owner feeds 126 old SAP booked-hours files (weekly until 2024-08, monthly after)
into Import > SAP-Buchungen. Decisions:

- **"YYYY-MM_KWnn" is a calendar week.** The month in the owner's names only says
  where the week was filed; the ISO year is the one whose week touches that month (KW 1
  filed under December is next year's). When the file name and the booking texts name
  different weeks, the **booking texts win** (the owner: what SAP has is right) and a
  line says so - the texts are what was booked, the name was typed by hand.
- **Files of the same period add up** in the plan (`groups.ts`): one plan per period,
  lines netted per receiver over all its files, one booking record with both document
  numbers. Applying them one after the other would have let the second file's
  "Replace" remove the first one's hours. Different periods on the same days stay
  refused.
- **The document number** is the 6-12 digit tail after "_" (an 8-digit date is not
  one) and is stored as **text** on the booking record (`documentNo`), two numbers
  joined with ", " - one record per period, and the owner only wants to look it up.
- **Unknown receivers default to a project with only its number** (`name: ""`)
  instead of the receiver as name: the owner names them later, and the list can show
  exactly those ("Nur diese zeigen"). See `docs/history/projects.md`.
- **Compact list from four periods on**; up to three keep the full blocks (the
  single-file view is unchanged). The choices "Ohne Projekt" and "Schon eingetragen"
  move above the periods as soon as more than one file is read, so a 2-file import
  does not show a per-file toggle that silently changes all files.
- **No "over" badge while a period has no worked hours** (spread by target): there
  every week would be "over" and the list would drown in red; the row says "noch
  keine Arbeitszeiten" and the note asks to import the SAP time statements first.
- **Drop limit 400 for text files** (`MAX_TEXT_FILES`), shared with the project list
  (no separate drop kind needed; 400 project lists are harmless). The dialog had no
  limit.
- **Browser preview:** the text-file picker stays the real one; `?demoBookings` in
  the address gives fictitious weekly files instead, so the project list import can
  still be tried with real files.

## 2026-11-25 - Prüfen › Gleitzeit und Urlaub (P4)

- **A second tab under Prüfen**, not a block in Insights (variant A of the sketch):
  Prüfen means "does TimeLedger agree with SAP?" - for one month (first tab) and over
  all years (second tab). The tab follows `params.section` and Back / Forward.
- **Which SAP figure a month end is compared with.** TimeLedger takes the payout on
  the month's last day; SAP prints its end before a payout it does not print and the
  next statement starts after it (and after a reset at the month change, which the
  import books on the next month's 1st). Comparing only the printed end would flag
  every month with an unprinted payout; comparing only the next start would flag the
  month before every reset. So the candidates are next start, printed end and printed
  end less the payout (the last only when SAP's next start is not the printed end),
  and the one closest to TimeLedger's end **plus the difference carried from the
  month before** counts. The carried part keeps a real difference from hiding behind
  "printed end less payout" in the last month. Checked on the fictitious old years:
  every month 2023-2025 agrees, including the reset, the missing month and the
  junction.
- **The sentence names where a difference arose**, not every month that differs: a
  balance is cumulative, so one day off in July makes every later month differ. Each
  month's step (its difference minus the last compared month's) finds the cause; all
  differing months still get the warning tint.
- **Reset column by note.** Corrections carry no kind; the import writes the note
  "Zurücksetzen auf 40 h" / "Reset to 40 h" in the language shown, so both are
  matched (`historyModel.ts` `isResetCorrection`); the shared logic takes the test as
  a parameter and holds no user text.
- **Vacation compared at the last month SAP has in the year**, and "Genommen" counted
  up to that month end (the sketch said "bis heute"): otherwise vacation taken after
  the last statement would read as a difference. Taken is derived as
  carry-over + entitlement + corrections − rest, with rest = `vacationRemainingAt`,
  so the row always adds up and equals Settings for a complete year.
- **A month without statement keeps its TimeLedger figures** in the table (SAP's
  columns say "kein Zeitnachweis"), so a year's sums still add up; the chart's line
  has a gap there as in the sketch.
- **Corrections open Settings at that correction**: `params.date` with the section
  marks the corrections of that date in the list and scrolls them into view (cheap,
  no new navigation field).
- **The table fits 1024 px**: narrower gaps between the nine columns, headers that
  may wrap, the correction's note at most two short lines.
- **Demo data has SAP balances** (`demoSapBalances.ts`) so the browser preview shows
  the tab without an import: one missing month and last month from the demo statement
  (so the sentence, the square and "Übertrag anpassen" have something to show).
  P3b's note "the demo has none" no longer holds; the storage round-trip test now
  saves `sapBalances.json` too.

## 2026-11-26 - Nothing falls away silently; remove a file before taking over

- **One shared problem shape** (`importers/problems/`) instead of one list per import:
  file, line / cell, day, the line as found, a reason and what the app did. The
  readers keep their own warning types (the history analysis counts statement codes);
  small adapters turn them into the shared shape. Reasons and consequences are
  dictionary keys; the user's values go in as parameters, never translated.
- **Noise stays silent**: GFOS lines with neither a date nor a clock time (the
  "ui-button" line, the heading) and SAP bookings lines without any digit were listed
  as "skipped" before and drowned the real problems. Considered: keeping them listed -
  rejected, they say nothing the owner can repair.
- **A mistyped clock time skips the GFOS line** ("7:6O" as start, "16:5O" as end). Before,
  a broken start made the parser take the next time as start, and a broken end read as
  "still clocked in" - both silently wrong. This is the one place where what is read
  changes; it follows the existing rule for "25:00".
- **An unreadable "Auswertungszeitraum" leaves that period's pages out** (warned once)
  instead of letting its days run into the period before. Only the label and its dates
  are kept of that header line, never name or number.
- **Excel: negative hours and hours typed as text** were dropped silently ("zero,
  negative and text are ignored"); now they are warned. Zero stays silent.
- **The project list keeps its own table**: it already named file, line, text, what
  happens and why, and also lists numbers seen twice, which are no reading problems.
- **Remove a file without a confirm**: nothing is applied yet, and "Dateien
  hinzufügen…" brings it back (a file of the same name is read again in its place).
  Row keys of the SAP bookings list moved from the file's place to a stable id, so
  expanded rows stay put when another file goes.
- **Warnings never block** taking over the rest, as before; the existing blocks stay
  (a period still to choose, overlapping periods, GFOS days ending before they start).

## 2026-11-26 - SAP bookings imported again; trash per row instead of "Dateien (n)"

The owner imported the same SAP bookings twice; every period then showed the booking
twice in the history, once as "Korrektur" (see `docs/history/booking.md`, same day).

- **"Imported before"** = a booking record with exactly the period's dates and an
  overlapping document number; only when one side has no number, the same hours per
  project / sub-position. Two different document numbers for one period are two SAP
  documents, not a re-import (Replace then works as before: correction + new record).
- **Replace replaces the earlier import's record** (with its corrections) instead of
  correcting it: what SAP has is the same booking, a correction would only be noise.
  Hand bookings with other hours, or records reaching beyond the period, still get a
  correction - that is a real difference to record.
- **Keep skips an imported-before period completely** (no hours, no record). Keeping
  and adding again would double the hours in the Timesheet, not only the booked ones.
  Considered: adding the hours but no record - rejected, the Timesheet would still be
  doubled.
- **Trash per row, no "Dateien (n)" in this import.** The owner checks each row of the
  overview; a row is a period, mostly one file, so removing belongs there. A row of
  several files of one period removes all of them and names them in the tooltip (the
  files only make sense together - they add up to one booking; to drop just one, the
  owner can choose the files again). One file alone has no trash ("Abbrechen").
  SAP-Zeitnachweise (rows are years) and Projektliste (rows are projects) keep their
  file list.

## 2026-11-27 - Sub-positions: the project list import asks; SAP import only booked ones

The project list import used to give new AF projects the list's sub-positions
silently. It now asks per list "Sollen die 23 neuen AF-Projekte diese
Unterpositionen bekommen: ...?" with nothing preselected, and "Übernehmen" waits for
the answer - the owner's AG projects have none and he must decide for each list. The
SAP bookings import gives a new project only the endings it booked (named from the
list). See `docs/history/projects.md`.

## 2026-11-27 - Newer SAP prints: short-name holidays, late reprints, labels, edge weeks

Found in the owner's real SAP files (read-only by the planning chat; described here with
made-up values).

- **Holidays with only their short name** ("Neuj", "Hl.3", ... without "MA nicht
  anwesend", SAP credits the target) are holidays now. Before, such a day was "other",
  the import filled it as "Sonstige Abwesenheit" and removed New Year's Day from the
  list. Also: a day without stampings on a holiday of the calendar being compared, with
  an unknown label or none, that SAP credits, is that holiday. Checked against the
  figures (SAP credits the target, or nothing on a day without target) so an unexcused
  day SAP debits is never hidden as a holiday.
- **Statutory holidays are never removed** by the import. A worked statutory holiday in
  SAP is rare and more likely an odd print than a change of the law; the company days
  24 / 31 Dec are the ones that really vary per year (removed when SAP shows a working
  day there - stampings or vacation with a target - and the preview says why). The
  brief said "with stampings"; vacation on 24 Dec equally means it was a working day
  that year, and keeping the holiday would put vacation on a holiday.
- **A holiday on a day without target** (Easter Sunday, a weekend) is neither added to
  the list nor a difference in Prüfen: it changes nothing.
- **Late reprints' "Resturlaub 0,00" = unknown.** Threshold: printed more than 6 months
  after the end of the period's last month. Normal prints come days after the month
  end, a corrected print within weeks; the yearly reprints years later. Decided in the
  parser (one place for Prüfen, the import and `analyze:sap`) and again when loading
  `sapBalances.json` (values stored before). Considered: only fixing it in the import -
  rejected, Prüfen would then still offer "Übertrag anpassen" towards 0.
- **Several prints of a month:** the later one is kept for the days (as before), but a
  balance it lacks or shows as 0,00 while another print has a value comes from that
  print (as the brief asked, for every balance; the analysis showed reprinted flextime
  balances continue correctly, so this only ever fills gaps). The stored month keeps
  the later print date and names the vacation's print in `vacationPrinted`, so the
  load-time rule never turns a real 0 of back then into unknown.
- **Whole-day labels** SAP credits ("Präsenz-/Z", "Absond. Co", "Sonst. KV-", "Corona
  ohn") stay "other paid absence" but keep SAP's label as the day's note ("SAP:
  Präsenz-/Zivildienst"; known cut forms in full words, unknown ones as printed). No
  new absence types: they are credited like any paid absence, and the note is enough
  to see what the day was. "Corona ohn" is not expanded - its full wording is unknown.
- **SAP bookings: a week at a month's edge** keeps its days, the month covers the rest
  (its range, week parts and booking record start / end there). Only for a week that
  reaches over the month's first or last day; every other overlap stays refused
  because there it is unclear which file holds which hours.

## 2026-11-27 - Project list: projects without a name get the list's name

The owner imported SAP time statements, then SAP booking lists (they create unknown
receivers with only their number, `name: ""`), then his project list - and the names
did not arrive, because every project he already had was "stays exactly as it is".
Now a matched project whose name is empty gets the list's name (`plan.named`), in the
same data change as the new projects (one undo step, also when nothing is new).
Nothing else of it changes: receiver (an "M" too), category, status, colour,
sub-positions. Other names of the same number go into its notes, as for a new
project (added below notes it already has). A project with a name is never changed,
and `applyProjectListPlan` checks the name again on the data it applies to.
The preview has its own line "120 Projekte ohne Namen bekommen den Namen aus der
Liste" with the list on request; the button says "n Namen übernehmen" when there are
only names, just "Übernehmen" when there are new projects and names.
**Not done, on purpose:** filling a missing receiver from the list by matching names.
Names are not unique, and a wrong match would book hours to a wrong receiver.

## 2026-11-27 - GFOS: a day stored as a whole-day absence, stampings pasted twice, "16.30"

Two independent reviews of 0.5.2 found that GFOS could credit the same time twice.

- **A whole-day absence or a taken-over value is a conflict, not "New".** Writing
  stampings onto a vacation day kept the vacation: 8.50 h worked plus 8.50 h vacation,
  +8.50 h phantom flextime. Now the preview names what is stored ("Vacation, whole
  day", "8.50 h taken over"), the day starts unticked and, when the user ticks it,
  the stampings replace the absence / value. Unticked by default because the owner
  may have entered the vacation on purpose (the GFOS row could be wrong); ticking is
  the explicit decision. A taken-over value counts as a conflict only on a day
  without clock times: next to clock times it is SAP's credit from the SAP check and
  stays (as before).
- **One stamping counts once.** Exact duplicates were already dropped, but the key
  included the note, so the same 09:00-11:00 with two notes became two intervals
  (overlap, 4 h). The key is now start + end; the notes are joined and a kind named
  by a note wins over plain office time.
- **"16.30" is a problem line.** A clock-out typed with a dot or comma was not seen as
  a time and the interval read as "still clocked in". Only an empty end cell means
  open now.
- **Holidays in the same undo step.** `applyDayEntries` (GFOS) and the Times area
  import generate the holiday years of their dates themselves; the GFOS command no
  longer does it separately.

## 2026-11-27 - W3 Imports: what two reviews of 0.5.2 found

Package W3 after two independent reviews; every refused or skipped input is now in the
import's problem list.

- **SAP bookings: only read lines may replace.** A period whose files have no readable
  booking line (empty file, only broken lines) does nothing - not even "Replace"
  removes hours there (`idle`). Lines netting to 0 are read lines: a booking and its
  cancellation may still clear a period. Considered: refusing the whole import -
  rejected, the other periods are fine.
- **One document has one content.** Same document number and the same booking lines
  (a copy, `.txt` + `.xls`) count once; same number with other lines blocks the
  import until one file is removed (we cannot know which is right). Answered for the
  owner's real files: 4 periods legitimately have two different documents - they
  have different numbers and still add up.
- **Keep decides per document**, not per period: a new document next to an imported
  one is taken over and its record names only it. A pasted supplement without a
  number is never taken for a numbered record by equal hours; a record without a
  number (older imports) is still recognised by hours.
- **A week booked before keeps its edge days** when its month comes later (stored
  Monday-Sunday records join `monthEdges`): same result as importing both together,
  re-import recognised.
- **"7.500" is refused, "*" lines skipped.** A single dot with exactly three digits
  reads two ways (7.5 h from an English session, 7,500 h); a value that size is never
  real, so the line is refused with a problem rather than guessed. "1.234,5" and
  "12.345.678" stay readable.
- **Statements: a newer 0,00 is real.** The general "newer zero = missing" rule is
  gone; only a late reprint's vacation 0,00 is unknown (`markLateReprint`, already
  null). A print without any day (cut off) never wins over a complete print and is
  warned (`noDayTable`). Page breaks continue the interrupted section; a bad day
  number does not move the day cursor; "Mehrarbeit" is skipped only as the
  subheader; UTF-16 is read via `decodeTextBytes`; problems of a month in two prints
  belong to the kept file by index (no object identity).
- **Files beyond 400 and same names.** The picker path reports files beyond the limit
  like the folder path (`tooMany`, problem `tooManyFiles`, not "no statement"). Files
  carry their path so same-named files from different folders stay apart and are
  shown with their folder; without a path (browser) the name decides.
- **Old years: nothing changes by itself.** A correction already on the 1st counts
  before the boundary gap (no duplicate reset, no opposite recalculation). The
  vacation year start stays the user's; the start SAP's figures show (where
  "Resturlaub" rises) is suggested in the preview and used only after "Beginn am …".
  A year set by the import stores a carry-over of 0 too, so a re-import leaves it.
- **Check › Flextime: unclear instead of closest.** When SAP's printed month end and
  the next opening disagree and neither TimeLedger's payout nor its correction on
  the next 1st explains it, the month shows both figures and "unklar" and is not
  compared. Picking the value closest to TimeLedger let two different month ends
  both "agree".
- **Excel: same date twice - merged, said.** The app stores one day per date, so the
  reader merges the rows (identical rows once; otherwise clock times side by side,
  hours added) and says so; preview totals are what is written. Considered: asking
  per date - rejected for a one-time import of a whole year; the problem list names
  both rows. Formula errors and formulas without a saved result are said with their
  cell; 24:00 is the end of the day; only used rows are visited; files over 30 MB
  are refused.
- **Area import: no guessing on a shared receiver.** Id, then receiver + name, then
  a receiver only one project has, then name; otherwise the user chooses (or "new
  project") and the import waits for the choice.

## 2026-12-02 - SAP bookings import learns the spellings of receivers (Y5)

The import kept only the newest spelling of a receiver (`codeChange` / `codeKept`
notes and badges). It now **learns a history** (`Project.spellings`) from each file's
period. Rules, chosen to stay close to what the import did before:

- **The newest still becomes the receiver** when the files are the newest the project
  has; when the project has hours after the files, its current receiver stays and
  applies again from the month after them (those hours were booked with it).
- Facts are grouped into runs of one spelling; the first run applies "from the
  beginning". Months outside the files keep what the project had, so re-dropping a
  few files never erases a change set by hand elsewhere.
- **"M" as tie-break**: a project without a history meeting a single spelling keeps
  its old receiver before it only when the files' spelling is the "M" one (the
  changeover added it). Otherwise the files' spelling applies from the beginning -
  assuming SAP never removed an "M".
- Matching still ignores a leading "M", so both spellings find the project.
- **Only learn the spellings**: the owner's old files were imported before this
  feature. Re-dropping them shows (with Keep, everything "imported before") a banner
  that changes nothing but the spellings - its own undo step, no hours, no records.
  Offered only when every file has a period (the month must be known).
