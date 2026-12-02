# SAP time statement check

At the end of the month SAP sends a time statement ("Zeitnachweisliste", a
fixed-width text file): the stampings of every day and what SAP credited. The
**Check** screen (German **Prüfen**, sidebar after Import, Ctrl+6; entry card
**Check SAP time statement** / **SAP-Zeitnachweis prüfen**) reads it and says, day by day, where SAP credited more or less than
TimeLedger, which clock times differ, and how the balances compare. Nothing is
written unless the user clicks a fix; every fix is one undo step.

The screen has two tabs: **SAP time statement** / **SAP-Zeitnachweis** (this
document) and **Flextime and vacation** / **Gleitzeit und Urlaub** - TimeLedger's
balances next to SAP's stored monthly balances over all years, see
`flextime-vacation-history.md`. The tab follows `params.section` ('statement' /
'history') and Back / Forward.

## In plain language

1. **Choose text file...** opens a file dialog (`.txt`); in the browser preview the
   button is **Load example** and returns a fictitious statement of last month.
   The file can also be **dropped onto the card** (see "Drag and drop" below).
   **Paste the text instead** opens a text field with a **Check** button.
2. Per evaluation period a card: a calm summary first ("22 Tage geprüft · 20
   stimmen überein · 2 Abweichungen · 3 nur Büro/Homeoffice anders"), then only
   the differing days, the group of kind-only days (point 4), the balances (with
   the uncredited time as last row), the flextime transfers and the core-time
   violations. A period that agrees completely says so in one line.
3. A differing day shows: the day (click = open it in the Timesheet), what differs
   in plain words ("SAP hat 0,25 h weniger angerechnet", "In SAP steht ein weiterer
   Zeitraum 17:10-17:40"), the fitting fix (or why there is none), and TimeLedger,
   SAP and the difference (SAP - TimeLedger) of the row's figure ("Angerechnete
   Zeit", or "Gleitzeit-Änderung" when only that differs). When the credited time
   differs and the clock times agree, a quieter second sentence names **why**, with
   the same reason search and words as the Timesheet (`rules/creditReason.ts`,
   `time-rules.md` "Days with SAP's value"): "Grund: SAP hat nach 19:00 nicht
   gestrichen - deine Regeln streichen 24 min", "Grund: SAP hat 30 min Pause
   abgezogen, die Regeln nur 15 min", "Grund: SAP hat 0,18 h wegen einer
   Kernzeitverletzung abgezogen" (then SAP's core-time note is not repeated), or "Der
   Grund ist nicht erkennbar". When no rule variant fits but SAP's "Ist.o.pRZ" shows
   another cut in the direction of the gap: "Grund: SAP hat außerhalb der Rahmenzeit
   0,34 h gestrichen, die Regeln 0,08 h" (this replaces the former sentence
   "Außerhalb der Rahmenzeit streicht SAP …, TimeLedger …").
4. **Kind-only days:** a day that differs only because SAP labels an interval
   "Homeoffice" where TimeLedger has office (or the other way round) - same start
   and end of every interval, same credited time - is not listed as a difference
   and not counted as "Abweichung". The summary names these days separately ("3 nur
   Büro/Homeoffice anders"; "nur die Art eines Zeitraums anders" when another kind
   such as a doctor's visit is involved), and one quiet group in the card holds
   them: the count ("3 Tage unterscheiden sich nur bei Büro/Homeoffice. Zeiten und
   angerechnete Zeit stimmen."), **Arten aus SAP übernehmen**, and "Tage zeigen"
   with one line per day (date = open the day; "13:30-16:30: in SAP Homeoffice
   statt Büro"). After the fix the group shows "Stimmt jetzt", the day lines are
   struck through and the summary counts the days as "behoben". A day that differs
   in kind **and** anything else stays a normal difference row.
5. After a fix the row stays, struck through, with "Stimmt jetzt" (after "SAP-Wert
   übernehmen" also "[SAP] SAP-Wert gilt, im Tag zurücksetzbar": the day now carries
   the SAP mark in the Timesheet), and the summary
   counts it as "behoben"; undo turns it back into a difference, redo fixes it again
   (the comparison always runs on the current data).
6. **Time credited by hand** (`time-rules.md` "Credited by you"): when SAP credits
   a day exactly what the rules plus the hand credit give, the check takes SAP's
   value silently when the statement is shown (`confirmsManual`,
   `confirmedManualCredits`, action `confirmManualCredits`, one undo step "SAP confirmed
   your credited time"): the day keeps no hand credit, carries the
   SAP mark instead of the pencil, and the card's summary says "1 Handwert von SAP
   bestätigt" / "2 Handwerte von SAP bestätigt". This is the only change the check
   makes without a click. When SAP credits differently, the day is a normal
   difference row with the sentence "Du hast 25 min von Hand angerechnet - SAP hat
   0,42 h weniger angerechnet" (`creditedManualLess` / `…More`) and "SAP-Wert
   übernehmen"; until then the hand value stays. No "Grund" line follows when SAP
   credits exactly what the rules alone give (the hand credit is the whole gap), and
   no frame-cut guess either.
7. **SAP-Werte übernehmen (n Tage)** in the card header (from two days): takes SAP's
   value on every "SAP-Wert übernehmen" row of the period, one undo step "Take all
   values from SAP", toast "SAP-Werte von 4 Tagen übernommen". Each replaces a hand
   credit on its day.
8. Statement days before the first day stored in TimeLedger, TimeLedger days before
   the statement's first or after its last listed day, and periods without any data
   in TimeLedger are named in one line, never listed as differences.
9. Lines that could not be read are listed at the end in the shared problem list
   (line, day, the line, why, what it means for the check; "Liste kopieren";
   `import-problems.md`).

## The file format

UTF-8 with byte order mark and CRLF in the real file; Windows-1252, UTF-16 (a
statement saved again in Notepad as "Unicode", with or without byte order mark) and
LF are read too - the same decoder as every text file (`decodeTextBytes`). One file
holds several evaluation periods, each starting with a page header; a period can run
over several pages: a header with the same period continues it, **and the section
the page break interrupted goes on** (day table, totals or lists - SAP does not
repeat the section title after the break). Fictitious example:

```
                                   Zeitnachweisliste
      gedruckt am:          05.12.2026                                Seite:   1
      Mitarbeiter   :       00001234  Doe Jane
      Kostenstelle        : 4711                    AZPRegel:            GLEITZT.
      Auswertungszeitraum       01.11.2026   30.11.2026

                                   Einzelergebnisse
      Tag Text        Beguz Enduz  erf.  Sollz Ist.Z. Ist.o.pRZ  Glz   pfl.   frei ...
      ---------------------------------------------------------------------------
      02  Mo          07:40 16:20  8,67   8,50   8,17   8,17   0,33-          GNMD
      04  Mi          07:05 08:00  0,92
          Arztbesuch  08:00 08:30  0,50
                      08:30 12:15  3,75
          Homeoffice  13:30 16:30  3,00   8,50   8,17   7,67   0,33-          GNMD
      05  Urlaub                          8,50   8,50          0,00           GNMD
      10  Nat.MA nicht anwesend           8,50   8,50          0,00           GNMD
          Wochensumme                    34,00  33,34  15,84   0,66-

                                   Summenübersicht
      GLZ-Saldo Vorperiode           12,00     ...
      GLZ-Saldo akt. Periode         14,35    0,00          Resturlaub      120,00
                             Zeitumbuchungen
|Beginn      Ende        Zeitumbuchungsart              Anzahl
 11.11.2026 11.11.2026  0005 Umbuchung: GLZ-Saldo         10,00-
                                   Zeitlohnarten
0KZV Kernzeitverletzung       13.11.2026       0,18
Anzahl der selektierten Personalnummern              :                          1
```

What the parser reads (`src/shared/importers/sapStatement/`):

- **Page header:** only `Auswertungszeitraum dd.mm.yyyy dd.mm.yyyy` (up to 10/2025
  SAP wrote it with a dash: `01.10.2025 - 31.10.2025`; both are read) and the date of
  `gedruckt am:` (`StatementPeriod.printed`, to tell two prints of a month apart).
  Every other header line (name, personnel number, cost center) is skipped without
  being looked at and never appears in a warning.
- **Two column layouts** (`StatementPeriod.layout`): `new` = `... erf.  Sollz Ist.Z.
  Ist.o.pRZ  Glz ... TAZP KuStd.`; `old` (up to about 03/2019, and in every
  "Vorläufige Einzelergebnisse" section) = `... erf.  Sollz  Rahmz   Glz ... TAZP`
  with no `Ist.o.pRZ` and no `KuStd.`. `Rahmz` is the credited time (same meaning
  as `Ist.Z.`), so `workedUncutHc` stays empty in the old layout.
- **Provisional days** ("Vorläufige Einzelergebnisse", a statement printed before the
  month end, with its own column header): read, but every day from that title to the
  end of the period gets `provisional: true` - they are planned, not final. They are
  never compared (and must never be imported); the title is no warning, and the week
  totals of that section are not checked (SAP's total also holds the final days of
  that week). One odd line there, `28  Zeitausglei   07:30,16:3 8,50 0,00 8,50-`, is
  read as a whole flextime day.
- **Day table ("Einzelergebnisse"):** a line starting with a 1-2 digit day number
  starts a day; the year and month come from the period (the month moves on when
  the numbers restart, for periods across a month end). Lines without a day number
  belong to the same day. The "Text" column (10 characters, cut: "Zeitausgle") is a
  weekday abbreviation or nothing for plain office work, or a label: `Homeoffice`,
  `Arzt...` (doctor's visit), `Zeitausgl...` / `Gleitz...` / `GLZ` (flextime),
  `Urlaub` (part of a day as vacation, interval kind `vacation`), `Krank...` (part
  of a day as sick leave, kind `sick`), and the recognised labels below (business
  trip, passive travel time, training). An unknown label is kept as it is (its kind
  is not compared). A day without
  stampings is a whole day: `Urlaub` (vacation), `Krank...` (sick),
  `Zeitausgl...` (flextime day), "... nicht anwesend" (public holiday or short-time
  work, below), anything else "other" with its label shown. A weekend line without
  stampings (`30  Sa   0,00 0,00 0,00   FREI`, also "So FREI" / "FREI") is a free day,
  not an absence (no `wholeDay`).
- **Holiday printed with its short name** (newer prints, also reprints of old
  years): only the short name in the "Text" column, without "MA nicht anwesend", and
  SAP credits the target (`01  Neuj   8,50 8,50 0,00`; 0 / 0 on a weekend). Known:
  "Neuj", "Hl.3", "Ostm", "Oste" (Easter Sunday), "Maif", "Himm", "Pfin", "Fron",
  "M.Hi", "Nat.", "Alle", "Ma.E", "1.We", "2.We", "Hlga" (24 Dec), "Silv" (31 Dec) -
  whole-day kind `holiday` (`dayLabels.ts` `isHolidayShortName`).
- **Holiday or short-time work (Kurzarbeit, 2020):** both are "... MA nicht
  anwesend". A holiday starts with its abbreviation glued on (`Nat.MA`, `NeujMA`,
  `HimmMA`, `MaifMA`, `FronMA`, `PfinMA`) and SAP credits the target; a short-time
  day starts with the weekday (`Do  MA nicht anwesend   8,50   0,00   8,50-`), keeps
  its target, credits 0 and lowers the flextime by the target: whole-day kind
  `shortTime`. The figures decide when they are clear (target credited = holiday,
  0 credited = short-time work), otherwise the weekday. In "Zeitumbuchungen" the line
  `01.04.2020 31.12.9999  KUA  Kurzarbeit   1,00` is a status, not an hours transfer:
  it is not returned as a transfer but kept as `shortTimeSince` (its first date).
  "KUA STD." of the totals is read as `shortTimeHc`.
- **Recognised labels** (`labelKind` on a stamping, `labelKinds` on the day):
  `Dienstreis` (cut "Dienstreise") or `DR` = business trip, `Passive RZ` = passive
  travel time, `Seminar/Ku` = training. On a stamping line (also a continuation line
  without day number), as a whole-day label (then the day stays "other";
  `Seminar/Ku` is credited with the target), or on a line of its own under a day
  (noted on that day, no warning). A stamping with such a label has the TimeLedger
  interval kind of the same name (`businessTrip`, `passiveTravel`, `training`;
  `stampingKind`), so "Take times from SAP" writes that kind (until 2026-11-25 it
  wrote an office interval with the label as note; such days now differ only in the
  kind and are grouped with "take kinds").
- **Columns:** `Beguz` / `Enduz` = start / end of a stamping ("24:00" is accepted
  as the end of the day; an end before the start - a forgotten clock-out over
  midnight, where SAP caps `Ist.o.pRZ` at 12,00 - is a warning, the stamping is left
  out and the day's figures and the rest of the month are still read), `erf.` = its raw duration. The day's figures stand on its
  last line: `Sollz` = target, `Ist.Z.` = credited time after break deduction and
  frame cut, including credited absences (doctor's visit, vacation, public
  holiday), `Ist.o.pRZ` = worked time **without the frame cut and without credited
  absences** (checked on the owner's real statement: lower than `Ist.Z.` by the
  doctor's visit, higher by the time cut before / after the frame time; empty on
  whole-day absences and holidays; field `workedUncutHc`), `Glz` = change of the flextime balance
  that day, including transfers booked that day. A trailing minus is negative
  ("0,33-"); "1.234,50" and a dot as decimal mark are read too.
- **Column positions:** numbers are right-aligned under the column header and a
  column can be empty (a vacation day has no `Ist.o.pRZ`), so each number goes to
  the header column whose right edge is nearest (at most 4 characters away, never
  going back). Without a header (or when a number is further off) the numbers are
  read by their order: after the clock times `erf.`, then target, credited,
  (Ist.o.pRZ when there are 4), flextime.
- **Wochensumme** lines are a self-check: when the sums of target, credited time or
  flextime of the days read since the last week total differ from the printed
  totals, a warning names the week. SAP's flextime total also holds transfers dated
  on a day without a day line (a payout on a Saturday month end), so transfers of
  that week (Monday to Sunday of its last day) without a day line are added first;
  the check therefore runs after the whole statement is read (`weekSums.ts`).
- **Summenübersicht:** `GLZ-Saldo Vorperiode`, `GLZ-Saldo akt. Periode`,
  `Resturlaub` (assumed to be hours). A late reprint's "Resturlaub 0,00" is read as
  unknown (below, "Late reprints").
- **Zeitumbuchungen:** two dates, a code, a text, an amount ("10,00-"). The transfer
  belongs to its first date. `KUA` / "Kurzarbeit" is a status (above), not a transfer.
- **Zeitlohnarten:** code, text, date, hours; `0KZV` (or a text with "Kernzeit") is
  a core-time violation.
- **Warnings** (codes, translated by the screen through `statementProblems`): unreadable
  line, a clock time that does not exist (`invalidClockTime`, with the time), a line of
  the transfers / wage types that does not fit (`unreadableListLine`, with the section),
  day outside the period, a day twice, a day without figures, week total not matching,
  an interval ending before it starts, no column header, an "Auswertungszeitraum" whose
  dates cannot be read (`unreadablePeriod`: that period's pages are left out instead of
  running into the period before), a figure of "Summenübersicht" the check uses without
  a readable value (`unreadableFigure`), day lines before any period (`noPeriod`), a
  period without any day line - a print cut off before "Einzelergebnisse"
  (`noDayTable`, at its "Auswertungszeitraum" line; the text is built from the dates,
  never the header line).
- **Day numbers:** a day number that is no date of the period ("32") is warned
  (`dayOutsidePeriod`) and does not move the day -> date cursor, so the following
  days of the month stay valid.
- **"Mehrarbeit":** only the subheader over the overtime columns ("====  Mehrarbeit
  Üstd. 50 %  Üstd. 100 %") is skipped (`isOvertimeSubheader`: the word on a line
  without a leading day number and without a clock time); a day or stamping line
  holding the word is read.

## Late reprints

SAP reprints old months (yearly reprints of old years): days and flextime balances
come out right, but the remaining vacation is printed as "Resturlaub 0,00". A print
made **more than 6 months after the end of the period's last month**
(`LATE_REPRINT_MONTHS`, `sapStatement/reprints.ts`) with "Resturlaub 0,00" therefore
counts as **unknown** (`vacationRemainingHc: null`, `vacationNotReprinted: true`). A
normal print comes days after the month end, a corrected one within weeks, the yearly
reprints years later - six months keeps them apart with room on both sides. A real
0,00 in a print of back then stays 0. So:

- the check (this screen) shows "not in the file" for such a period and offers no
  "Übertrag anpassen";
- where several prints of a month are collected (import of old years,
  `analyze:sap`), the later print is kept for the days - but a print **without any
  day** (cut off) never wins over one with days (`better` in `sapHistory/collect.ts`,
  reason `withDays`) - and a balance it **lacks** (null) comes from the other print
  (`withBalancesOfOtherPrints`; the vacation's print date as `vacationPrinted`). A
  0,00 the newer print shows is a real balance and wins for flextime and vacation
  (`pickBalance`); only a late reprint's vacation 0,00 is unknown, and that is null
  already;
- SAP's stored monthly balances (`sapBalances.json`) merge the same way, and a late
  reprint's 0,00 stored before 2026-11-27 is read as unknown when loading
  (`cleanSapBalances`) - so Prüfen › Gleitzeit und Urlaub and the vacation chain skip
  it instead of comparing with 0.

## Whole-day labels the app knows by name

Days without stampings SAP credits with the target, besides vacation & co.:
"Präsenz-/Z" (Präsenz-/Zivildienst, military / civil service), "Absond. Co"
(Absonderung Corona, quarantine), "Sonst. KV-" (sonstige KV-Freistellung), "Corona ohn"
(cut, the rest unknown) are whole-day kind "other" as before; `sapLabelName`
(`dayLabels.ts`) gives the full words of the known cut forms (unknown ones keep SAP's
text). "Seminar/Ku" (Seminar/Kurs) is a whole day of training (below). The import of
old years keeps the label as the day's note (`sap-old-years-import.md`).

## Comparison rules

Per day (`compareDay.ts`), with a tolerance of 0,01 h:

- **Stampings** against the day's clock intervals: same start and end = the same
  interval (then its kind is compared where the label tells it: office, home
  office, business trip, passive travel time, training, doctor's visit, flextime,
  vacation, sick); overlapping leftovers = the same interval with
  other times; the rest = missing on one side. Notes are never compared. No
  intervals in TimeLedger = "clock times missing"; no stampings in SAP = "SAP has
  no clock times".
- **Credited time:** SAP `Ist.Z.` against TimeLedger **workedHc + absenceCreditHc**
  (credited by the rules or taken from the time system, doctor's visits included,
  plus vacation / sick / other paid absence, also as vacation / sick intervals). On a day SAP marks as public holiday
  SAP credits its target (8,50 / 8,50) while TimeLedger sets the target to 0, so
  SAP's target is taken off SAP's credit first (both then show 0 on a holiday
  without work).
- **Kind only:** when every difference of a day is a kind difference of an
  interval with the same start and end (so the credited time and the flextime
  change agree too), the day's fix is "take kinds" and the screen groups it (see
  point 4 above). Business trip, passive travel time and training are credited
  exactly like office, so such a day is a kind-only day like office / home office
  (the group's title then says "kind of an interval"; the office / home office
  wording is kept for days that differ only there). The rule is about the figures,
  not about which kinds: a doctor's
  visit where TimeLedger has office (or the other way round) is credited the same
  on both sides and is grouped as well; a flextime interval is never credited, so
  flextime against office / home office always changes the credited time and stays
  a normal difference row. Vacation against sick (same times) is credited the same
  and is grouped too; "take kinds" then moves the hours between the vacation account
  and sick leave.
- **Frame cut** (`frameCut.ts`): SAP's cut of a day = `Ist.o.pRZ` - (`Ist.Z.` -
  the durations of the day's credited absence stampings: doctor's visits, vacation
  and sick intervals - and of its **passive travel time** stampings: "Ist.o.pRZ" is
  the worked time *ohne passive Reisezeit*, so on such a day it is far below the
  credited time; SAP credits and cuts passive travel like office, so taking its
  full duration off gives the right cut),
  never below 0; null when the day has no `Ist.o.pRZ`. TimeLedger's = the day's
  uncredited time (`uncreditedMin`). A day with a taken-over value counts as
  settled and is left out on both sides (as in the uncredited-time list). On a day
  whose credited time differs and that no rule variant explains, the reason is SAP's
  cut (`frameCutReason`) when the cuts differ by more than 0,01 h and the difference
  points the same way as the credited gap (SAP cuts more and credits less, or the
  other way round).
- **Flextime change:** SAP `Glz` minus SAP's own transfers dated that day against
  TimeLedger's `flexDeltaHc`. It is listed only when it differs by more than the
  credited time does (otherwise the credited difference already explains it). When
  SAP lists a core-time violation that day and the flextime is lower by exactly
  its hours, the row says "SAP hat 0,18 h wegen einer Kernzeitverletzung
  abgezogen" instead.
- **Target:** SAP `Sollz` against the weekday schedule (`scheduleHc`, which keeps
  its value on holidays).
- **Provisional days** ("Vorläufige Einzelergebnisse") are not compared; TimeLedger
  days after the last final day are named as "not listed".
- **Short-time work** (SAP `shortTime`) is compared as a kind of day like a
  whole-day absence: TimeLedger has its own whole day "Kurzarbeit" (`shortTime`,
  nothing credited, flextime minus the target). An empty TimeLedger day shows "SAP:
  Kurzarbeit" with "Abwesenheit aus SAP übernehmen". The screen names it
  "Kurzarbeit".
- **Whole day of training:** SAP shows it as a day without stampings labelled
  `Seminar/Ku` ("other" with `labelKinds: ['training']`), credited with its target.
  TimeLedger's whole day of training credits the same (its target as worked), so the
  day agrees; an empty TimeLedger day gets "take absence" -> training.
- **Holiday in the app's calendar:** a SAP day without stampings on a date that is a
  public holiday in TimeLedger's list, with an unknown label, a holiday name or no
  label, and SAP crediting its target (or nothing on a day without target), counts
  as that holiday (`withCalendarHoliday`) - never as "other" or a difference. A
  recognised label (training, the known whole-day labels above), vacation, sick,
  flextime off or a day SAP debits stays what it is.
- **Kind of day:** a public holiday on one side only (SAP with a target and no
  holiday label counts as "no holiday"; a holiday SAP shows on a day without target -
  Easter Sunday, a holiday on a weekend - changes nothing and is no difference); a whole-day vacation / sick / flextime day
  on one side but not the other. An unknown SAP label is not compared (but see
  "Abwesenheit aus SAP übernehmen" below: on an empty TimeLedger day it can still
  be taken over).
- **Only on one side:** a day with time data in TimeLedger that SAP does not list
  (within the listed days) and a day SAP shows with figures but no stampings while
  TimeLedger has nothing.

Per period (`comparePeriod.ts`):

- **Flextime balance** before the period (SAP `GLZ-Saldo Vorperiode` vs TimeLedger's
  balance at the end of the day before) and at the end (`GLZ-Saldo akt. Periode` vs
  the balance at the end of the last day, corrections included). Before the
  flextime start date TimeLedger has no value.
- **Remaining vacation** at the end: SAP `Resturlaub` vs TimeLedger's entitlement +
  carry-over of the vacation year containing the period end + vacation corrections
  dated from that vacation year's start to the period end - vacation hours of those
  days (`vacationRemainingAt`; planned days after the period do not count). The
  vacation year starts on the day set in Settings > Vacation (default 1 January;
  SAP grants the new entitlement on the employee's start day).
- **Transfers** (`payoutCheck.ts`): a transfer on a month end whose amount is minus
  that month's **monthly payout** (Settings > Flextime) is covered by the setting
  ("Durch die monatliche Auszahlung abgedeckt"). Every transfer is also matched one
  to one with a flextime correction of the same date and amount; a covered transfer
  with such a correction counts twice ("Doppelt gezählt"). A transfer that is not
  covered (other amount, other date, no payout set) is shown as before.
- **Missing payouts:** a month end inside the period where the setting deducts but
  SAP has no covering transfer is listed ("SAP hat für Oktober keine Auszahlung
  gebucht", with the hint that if SAP books it later the month can be marked as paid
  out again in the Timesheet or in Settings). A month in **Monate ohne Auszahlung**
  (`settings.flextime.payoutSkips`) is not due, so it is never listed (and a transfer
  on its month end is not covered by the setting). An older flextime correction of
  +payout on that date still cancels it ("Durch eine Gleitzeit-Korrektur
  aufgehoben"); such corrections are left as they are.
- The flextime balances compare as before: the app's balance includes the payout,
  SAP's the transfer, so a covered transfer agrees.
- **Core-time violations:** each with whether TimeLedger shows its core-time hint
  that day (and how many hours it finds uncovered).
- **Uncredited time** ("Gestrichene Zeit (außerhalb der Rahmenzeit)", last row of
  the balances table, with an info tooltip): the sum of the checked days' cut on
  both sides (above). SAP shows "nicht in der Datei" when no checked day has an
  `Ist.o.pRZ` value. SAP rounds `Ist.Z.` and `Ist.o.pRZ` separately, so a day can be
  0,01 h off (06:40-12:40 with the frame from 06:45: SAP 0,09 h, TimeLedger 0,08 h);
  the period therefore allows 0,01 h per day with a cut before it shows a
  difference. Information only: no fix, it does not change "everything agrees",
  and the row is hidden when neither side cut anything.
- Which days are checked: statement days from the first day stored in TimeLedger
  on, plus TimeLedger days with time data between the statement's first and last
  listed day. A period without any stored day is not checked.

## The fixes

| Fix | When | What it stores |
| --- | ---- | -------------- |
| **Zeiten aus SAP übernehmen** | stampings differ, SAP has stampings, TimeLedger has no whole-day absence that day | replaces the day's clock intervals with SAP's (kinds from the labels; an unknown label becomes an office interval with the label as note). Project hours, absence, note and a taken-over value stay - except a part-day vacation / sick absence in hours when SAP's stampings hold that kind as clock time ("12:00-16:15 Urlaub"): it gives way, so the day does not count it twice (`withoutReplacedAbsence`; the same applies to "Arten aus SAP übernehmen"). Undo step "Take times from SAP" |
| **Alle Zeiten aus SAP übernehmen (n Tage)** | at least two such days in a period | the same for all of them, one undo step (kind-only days are not among them) |
| **Abwesenheit aus SAP übernehmen** | SAP shows a whole-day absence (a day without stampings, `absenceFix.ts`) and TimeLedger has none or another one, has **no clock times** that day and no public holiday. SAP label -> absence: `Urlaub` -> vacation, `Krank...` -> sick, `Zeitausgl...` / `Gleitz...` / `GLZ` -> flextime off; any other label ("Dienstreis") -> other absence, but only when TimeLedger has no absence at all and SAP credits exactly its target (a label SAP does not credit stays "open the day"). Short-time work ("Do  MA nicht anwesend", `shortTime`) -> Kurzarbeit; a whole day labelled `Seminar/Ku` -> a whole day of training, only when SAP credits exactly its target (it may replace another absence). Holidays ("... nicht anwesend") are not taken | the day's whole-day absence of that type, as the Timesheet's absence switch stores it (`takeAbsenceEntry`); it replaces another or a part-day absence. Project hours and note stay; a taken-over worked value goes (a whole-day absence has no work). The day then agrees (credited time, vacation hours, flextime). Undo step "Take absence from SAP", toast "Mi 21. Okt: Zeitausgleich aus SAP übernommen". With clock times in TimeLedger the row keeps "SAP hat für diesen Tag keine Zeiten" and "Öffne den Tag und prüf ihn" - nothing is overwritten |
| **Alle Abwesenheiten aus SAP übernehmen (n Tage)** | at least two such days in a period (next to "Alle Zeiten aus SAP übernehmen" in the card header) | the same for all of them, one undo step "Take all absences from SAP", toast "Abwesenheiten von 2 Tagen aus SAP übernommen" |
| **Arten aus SAP übernehmen** | the group of kind-only days (point 4) | changes only the kind of the intervals with the same start and end to SAP's on all those days; times, notes, project hours, absence and a taken-over value stay. One undo step "Take kinds from SAP", toast "Arten von 3 Tagen aus SAP übernommen" |
| **SAP-Werte übernehmen (n Tage)** | at least two "SAP-Wert übernehmen" rows in a period | the same for all of them (`takeAllValues`, `takeSapValues`), one undo step "Take all values from SAP" |
| **SAP-Wert übernehmen** | stampings and kind agree, credited time differs, SAP has stampings | removes time credited by hand (`takeValueEntry`); `workedOverrideHc = SAP credited - TimeLedger's absenceCreditHc` (so worked + credited absences = SAP), with `workedOverrideSource: 'sapStatement'`: the day then says "Aus SAP-Zeitnachweis übernommen" ("Taken from the SAP time statement") and carries the SAP mark with the reason. When the reason is SAP's core-time violation, its hours are kept with the value (`workedOverrideCoreTimeHc`), because only the statement knows them. Not offered when that would be negative ("SAP rechnet weniger an, als die Abwesenheit abdeckt"). The day then counts as settled for uncredited time. Project hours stay - more than the new value shows as over-assigned |
| **Als Gleitzeit-Korrektur übernehmen** | a transfer TimeLedger does not have and the payout setting does not cover | a flextime correction (Settings > Gleitzeit) with the transfer's date, amount and text |
| **Auszahlung für diesen Monat aufheben** | a month end where the payout setting deducts and SAP booked nothing | adds that month to the months without payout (`payoutSkips`, `payoutSkipMonth`); the row then disappears. Only that month; the rows stay. Toast "Oktober 2026: keine Auszahlung in diesem Monat". Undo step "Cancel monthly payout (SAP check)" |
| **Korrektur löschen** | a transfer covered by the payout setting that also has a correction of the same date and amount | deletes that correction. Undo step "Delete doubled flextime correction" |
| **Als Startwert übernehmen** | balances block: the flextime balance before the period differs, or TimeLedger keeps none yet (before the flextime start) | after a confirm (it changes which days count): flextime start date = first day of the period, start balance = SAP's "GLZ-Saldo Vorperiode". Undo step "Take flextime start value from SAP" |
| **Übertrag anpassen** | balances block: "Resturlaub am Ende" differs (`PeriodCheck.vacationFix`, `carryOverFix`) | after a confirm that names the vacation year, the old and new carry-over, SAP's value and the vacation year start (with "if SAP starts it on another day, change that first"): carry-over of the vacation year containing the period end += SAP - TimeLedger, so the remaining vacation at the period end equals SAP's. 0 removes the entry. Undo step "Adjust vacation carry-over (SAP check)", toast "Carry-over into the vacation year … is now … h". Not offered when SAP has no value (the row says "not in the file") or the values agree; when the needed carry-over would be beyond ±999 h, a quiet line says so and points to the entitlement and the vacation year start |

Without a fix the row says why: a whole-day absence in TimeLedger where SAP has
stampings, no stampings in SAP, a kind difference, a target difference, SAP's core-time deduction, or "open
the day".

## Drag and drop

The same for every place that opens a file: Check (SAP time statement, one `.txt`),
Import > SAP-Zeitnachweise (many statements of old years, `.txt`, at most 400:
`docs/features/sap-old-years-import.md`), Import > SAP-Buchungen and Import >
Projektliste (one or more `.txt` / `.xls`, at most 400 - SAP bookings of old years come
as one file per calendar week, `MAX_TEXT_FILES`), Import > Alte
Excel-Arbeitsmappe (one `.xlsx` / `.xlsm`). GFOS is pasted, not a
file, so it takes no drop.

- The entry card is the drop area (`FileDropZone`, `ui/FileDrop/`). While a file is
  dragged anywhere over the window, the card shows a dashed accent frame with "Datei
  hier ablegen" / "Dateien hier ablegen" and the endings it takes; right over the card
  the frame gets stronger. While a file is being read the card takes nothing.
- A file of another type ("Diese Datei passt hier nicht - erwartet: .txt.") or more
  files than the place takes ("Hier bitte nur eine Datei ablegen.") gives one quiet
  line below the card; nothing is read. The next drag hides the line. A place that
  takes several files names its limit ("Hier bitte höchstens 20 Dateien auf einmal
  ablegen."). On Check, several dropped files get "Mehrere Monate oder alte Jahre?
  Unter Import › SAP-Zeitnachweise übernimmst du ganze Jahre auf einmal." and **Zum
  Import**, which opens that tab with the dropped files.
- A file dropped anywhere else (or on a screen without a drop area) does nothing: the
  window refuses it (`fileDragState.ts`, and main refuses any navigation away from the
  app, `window.ts`).
- Once a preview or result is shown, its own "choose other file" button starts again;
  the drop area is the entry card only.
- **Privacy, as with the dialog:** the preload turns the dropped file into its path on
  disk (`webUtils.getPathForFile`) and sends only the path; main checks it again
  (absolute path, ending, count: `expectDroppedPaths`) and reads it with the same
  reader as a picked file. A file without a path on disk (dragged out of a web page)
  is refused ("Die Datei konnte nicht gelesen werden" for the statement). The browser
  preview reads the dropped file itself and parses it the same way; a dropped
  workbook gives the fictitious example there (the workbook reader runs in main).

## Privacy

- The file is read and parsed in the main process; only the parsed result travels
  to the screen. A dropped file the same way (only its path crosses to main). It holds dates, clock times, figures, labels, transfer and wage
  type texts - no name, personnel number or cost center.
- Pasted text stays in the text field until "Check"; only the parsed result is kept
  in the screen's state, and nothing of the statement is saved unless a fix is
  clicked (then only that day's times, value or correction).
- Warnings keep the text of unreadable lines of the day table, the totals and the
  lists only, cut to 140 characters; of a header line only "Auswertungszeitraum" and
  its dates (never name or number).
- Tests, demo and docs use only the fictitious Jane Doe / 1234 statement.

## Where the code is

| What | Files |
| ---- | ----- |
| Result types | `src/shared/types/sapStatement.ts` |
| Parser | `src/shared/importers/sapStatement/` `parse.ts` (sections, days, periods, provisional section), `dayBuild.ts` (one day from its lines: stampings, figures, whole day, labels), `dayLabels.ts` (short holiday names, known whole-day labels in full words, a day on a calendar holiday), `reprints.ts` (late reprints: remaining vacation unknown, balances from another print of the month), `periodBuild.ts` (new period, totals, lists, day number -> date, end of reading), `weekSums.ts` (week total self-check), `dayLine.ts` (one line of the day table, column positions, old / new layout), `sections.ts` (titles, period, print date, totals, transfers, KUA status, wage types), `tokens.ts` (numbers, dates, labels, holiday vs short-time work), `decode.ts`, `errors.ts`; tests `parse.test.ts` with `statementFixture.ts`, `parseOld.test.ts` with `oldStatementFixture.ts` (old layout 2019, short-time work 2020), `reprints.test.ts` with `reprintFixture.ts` (a late reprint of January 2019 with short holiday names and whole-day labels; the prints of back then in the old layout) |
| Comparison and fixes | `compareStampings.ts`, `compareDay.ts`, `dayFix.ts` (which fix a differing day gets), `frameCut.ts` (cut time SAP vs TimeLedger, `frameCutReason`), `comparePeriod.ts`, `payoutCheck.ts` (transfers against the monthly payout and corrections), `absenceFix.ts` ("take absence"), `valueFixes.ts` ("take SAP value" for one / all days, the confirmed hand credits; test `manualCredit.test.ts`), `fixes.ts`, `checkTypes.ts`; tests `compare.test.ts`, `payoutCheck.test.ts`, `awayStampings.test.ts` (vacation / sick stampings), `travelStampings.test.ts` (business trip / passive travel stampings, frame cut, whole day of training), `absenceFix.test.ts` (with `compareTestData.ts`, the app data matching the fixture); `vacationRemainingAt` in `src/shared/rules/vacation.ts` |
| Main process | `src/main/ipc/sapStatementHandlers.ts` (`pickSapStatement`, `readSapStatementFile`), dropped files `src/main/ipc/dropHandlers.ts` |
| Drag and drop | `src/renderer/ui/FileDrop/` (drop area, drag state, window guard), rules `src/shared/util/fileDrop.ts` + `src/shared/importers/droppedFiles.ts`, preload `openDropped...` |
| Store actions | `src/renderer/data/actions/sapStatementActions.ts` |
| Screen | `src/renderer/features/importer/sap/*` (kind-only group `SapKindOnly.tsx`, uncredited-time row `SapFrameCutRow.tsx`), `useSapCommands.ts`, `logic/sapText.ts` (incl. the reason sentence, `diffSentences` / `sentencesOf`; wording in `common/SapDifference/sapDiffText.ts`), `logic/sapModel.ts` (+ `logic/sapLogic.test.ts`), texts `i18n/*/sapCheck.ts` |
| Demo | `src/shared/demo/demoSapStatement.ts` (last month of the demo data with one day credited 0,25 h less because SAP cuts 0,25 h more outside the frame time, two days where SAP has home office for an office interval (kind-only), "Ist.o.pRZ" following SAP's rule, one extra stamping 17:10-17:40, one transfer TimeLedger lacks, the month-end payout of the demo setting (10 h from last month on) covered by the setting, one core-time violation, a remaining vacation 8,50 h higher than TimeLedger's so "Übertrag anpassen" shows), `demoSapDay.ts` (one day as SAP prints it), `statementWriter.ts` (writes the fixed-width text, week totals including transfers without a day line; round-trip test `demoSapStatement.test.ts`) |
| History analysis of many old statements (`npm run analyze:sap`) | `src/shared/importers/sapHistory/`, `scripts/analyze/sapHistory.mts`; see `docs/features/sap-history-analysis.md` |
