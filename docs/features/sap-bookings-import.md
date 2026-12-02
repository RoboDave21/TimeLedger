# SAP bookings import

The owner books his hours in SAP by hand, once a month (others once a week). SAP's
list of what was booked has no days and no weeks - only one total per receiver.
Import > **SAP bookings** ("SAP-Buchungen") reads that list, asks which month or week
it was booked for, and puts the hours into TimeLedger as week-level hours ("Whole
week" / "Ganze Woche"), spread over the weeks by the worked hours. Approved sketch:
`docs/design/import-and-subpositions/s3-sapbookings.png`. Decisions:
`docs/history/import.md` (2026-11-23).

## In plain language

1. **Choose files...** ("Dateien auswählen...", many at once - the dialog has no
   limit, a drop takes up to 400 files; each file is booked for its period, files of
   the same period add up), **drop them onto the card** (drag and drop, see
   `sap-statement-check.md` "Drag and drop") or **Paste text instead**. `.TXT` and `.XLS` (SAP saves the same text
   under both names); UTF-16 with byte order mark, UTF-8 or Windows-1252.
2. Per file a block: the file name with "9 lines · 114.00 h", then
   - **Booked for** ("Gebucht für"): *Month* or *Calendar week*, the month (or week
     number) and the year. Always asked; prefilled when the file name
     (`Buchungen_2026-09`, `Okt_2026`, `KW37_2026`, the owner's old weekly files
     `SAP_gebuchte_Stunden_2022-08_KW34_123456789` = **calendar week 34 of 2022**,
     not August - the month only says where the week was filed; KW 1 filed under
     December is next year's, KW 52 / 53 filed under January last year's) or else the
     booking texts ("Muster: September 2026", "Gesamtstunden November 2016", "KW34
     August 2026") name one, with "recognised from the file name - please check". When
     the file name and the booking texts name different calendar weeks, the booking
     texts win and a line says so ("Der Dateiname nennt KW 34, die Buchungstexte eine
     andere Woche - die Buchungstexte gelten."). Nothing recognised: "not recognised -
     please choose", and nothing can be taken over until a period is chosen. Switching
     month <-> week keeps the place (the week of the month's first Thursday; the month
     of the week's Thursday). A week that spans two months says so, and one quiet line
     below says how much goes to which month: "KW 40 → September 17,66 h · Oktober
     62,34 h" (the SAP hours spread onto each month's part; a month whose part gets
     nothing - only a Sunday - is left out; `monthSplit` in `logic/sapBookingsModel.ts`).
     The Timesheet shows the same split: Whole week of a split week is that month's
     part only and names its range in the column head. **Several files
     for the same period add up** (two SAP documents for one week): one block / row
     for the period, "2 Dateien werden addiert", their lines netted per receiver
     together; choosing a period there changes it for all of them. Different periods
     on the same days (a month file and a week file in it): red sentence, nothing can
     be taken over - **except a week at a month's edge** (the switch from weekly to
     monthly booking: "KW39 2021" = 27 Sep - 3 Oct next to "Oktober 2021"): the week
     keeps its days inside the month, the month spreads its hours over the rest of its
     days, and the month's block says it in one quiet line under "Gebucht für"
     ("Oktober 2021 beginnt hier am 4. Okt – 1. – 3. Okt gehören zu KW 39"; at the end
     "September 2021 endet hier am 26. Sep – …"; one day: "1. Sep gehört zu KW 35").
   - **Without project** ("Ohne Projekt"): receivers TimeLedger does not know, per
     project number: hours, **Create project** (default; a name field, empty = a
     project **with only its number**, named later in Projects - see `projects.md`
     "Projects without a name"; execution projects "mit Unterposition Plant design")
     or **Skip** ("these 7.50 h do not go into TimeLedger"). The choice holds for
     every file of the import.
   - **Already entered** ("Schon eingetragen"): "In October 2026 there are already
     155.42 h on projects." with **Replace with SAP** (default, the owner: SAP wins) -
     "These 155.42 h go; SAP's hours take their place." - or **Keep** - "They stay;
     SAP's hours are added on top." (With more than one file the choice is above, for
     all files.)
   - **Good to know**: correction lines ("1 correction line with negative hours -
     netted per receiver"), receivers that add up to 0 or less ("nothing to enter"),
     a personnel number other than
     the one in Settings > Profile, the document number(s), and - when the period has
     no worked hours yet - "Noch keine Arbeitszeiten - erst die SAP-Zeitnachweise
     importieren, sonst wird nach dem Soll verteilt."
   - **How the hours go into the weeks** (table): one row per project · sub-position
     with its receiver and what happens to it (*new*, *new sub-position*, *archived,
     becomes active*, the spelling notes "neue Schreibweise ab April 2025 - AF100900
     bleibt für März 2025 und früher" / "frühere Schreibweise AF100900 bis März 2025 wird
     gemerkt", see "Spellings in SAP"); one column per week part ("Week 40", "1 - 4 Oct");
     the SAP total set apart. With *Keep* the hours already entered follow as quiet
     rows ("already entered, stays"). Sums: **On projects**, **Worked** (Ist),
     **Rest, stays on cost center**. A week part with more on projects than worked
     gets the filled red badge ("0.36 over") and a sentence why under the table
     (kept hours -> balance in the Timesheet or choose Replace; otherwise SAP has
     more than the worked hours there). Not while the period has no worked hours at
     all (then everything would be "over"; the note above says why instead).
3. **Many files** (old years: one file per calendar week, see "Many files" below):
   the choices for all files on top, then one row per period instead of one block
   per file.
4. Footer: **Mark as booked in SAP** ("Als in SAP gebucht markieren", ticked) and one
   button **Take over 106.50 h** ("106,50 h übernehmen"). Everything is **one undo
   step**; a toast with Undo, then a note "106.50 h from SAP are in the Timesheet now"
   with **Open in Timesheet** (first day of the earliest period), hidden after undo.

## Many files

With more than one file, above the periods: **Für alle Dateien** "22 Dateien · 21
Zeiträume · 853,00 h", then

- **Ohne Projekt** for all files: "4 Empfänger kennt TimeLedger noch nicht - 295,50
  h" with **Nur mit Nummer anlegen** (default: every unknown receiver becomes a
  project with only its number; "benennen kannst du sie später unter Projekte") or
  **Alle überspringen**. Single receivers can still be named or skipped in a period's
  details; then the line says "in manchen Zeiträumen einzeln gewählt".
- **Schon eingetragen** for all files: "In 2 Zeiträumen stehen schon 77,74 h auf
  Projekten." with **Durch SAP ersetzen** (default) / **Behalten**.

Up to three periods keep one full block each (as for one file, without their own
replace / keep). More periods: a **compact list**, one row per period in date order
(`SapBookingsPeriodList`): period ("KW 34 2022", "Oktober 2024"; "2 Dateien werden
addiert"; a week across two months "→ September 17,66 h · Oktober 62,34 h"), document number(s), lines, SAP hours, projects "1 neu · 3 bekannt", hours
worked in TimeLedger in that period, and the state: *ok*, *noch keine
Arbeitszeiten* (spread by target), the filled red "0,55 zu viel" badge (more on
projects than worked - taken over anyway), *Zeitraum wählen*, *überschneidet sich*,
*nichts einzutragen*. A click on a row (or its chevron) shows that period's full
block below it (period choice, receivers, spread table). Under the list: how many
periods have no working times yet (import the SAP time statements first), and the
periods with more on projects than worked. Logic: `logic/sapBookingsMany.ts`.

In the browser preview (`npm run dev:web`), open `http://localhost:5199/?demoBookings`
(with `&reset` for fresh demo data): **Choose files...** then gives fictitious weekly
files two years back (`src/shared/demo/demoSapBookingsHistory.ts`: a week across two
months, a week with two documents, a file whose name says another week than its
texts, unknown receivers, a month file, two recent weeks with worked hours).

## Document numbers

The last 6-12 digits after "_" at the end of a file name are the **SAP document
number** (Belegnummer): `..._KW34_123456789.txt` -> 123456789 (an 8-digit date like
`20260930` is not one; `documentNoOf`). With "Mark as booked in SAP" the period's
booking record keeps it (`BookingRecord.documentNo`; two files of one period: both,
"123456789, 123456790"). The SAP Booking screen shows and edits it
(`docs/features/booking.md`).

### Same document twice

One SAP document has one content (`documents.ts`, `documentIssues`): a later file
with the number of an earlier file of the same import is

- a **copy** when its booking lines are the same (a renamed copy, or the `.txt`
  and `.xls` export of one document; order and line numbers aside): it is shown
  ("… ist derselbe Beleg wie … – wird nur einmal gezählt") and in the problem list
  (`documentCopy`, "Wird nur einmal gezählt."), but adds nothing (`copyOf` on its
  source);
- a **conflict** when its lines differ: a red note in its period and a problem
  (`documentConflict`, "Nichts lässt sich übernehmen, bis eine der beiden Dateien
  entfernt ist."); the import is not ready until one file is removed with its
  trash button (`conflictWith`).

The document numbers a record names are exactly the documents taken over (no copy,
no conflict, not kept as imported before: `documentNosText`). Files without a number
(pasted text) are never matched.

## The file format

Tab-separated, one line per receiver: line number (`0001`), two org numbers,
**receiver** (PSP element `AG100100.010`, `MAG100100.010`, `AF100300.3.00.07`,
`AF100300.3.00.05.02`, `EN...`, or a cost center), **hours** (right-aligned, German:
`30`, `42,500`, `1.234,5`; a minus in front or behind for a correction), **unit**
(`H`, older files `STD`), personnel number, the **free booking text**, an EUR amount,
`EUR`, a number. CRLF, blank lines at the end. The columns are found from the unit
(hours right before it, receiver before them), so an extra or missing column in front
does not matter. More than two decimals are rounded half up. Hours with a single dot
and exactly three digits and no comma ("7.500") read two ways - 7.5 h from an
English SAP session or 7,500 h - and are refused (`ambiguousHours`,
`isAmbiguousHours`); "1.234,5", "12.345.678" and "42.5" stay readable. A line starting
with `*` or `**` is a subtotal of SAP's list and skipped (`subtotalLine`) - it would
count the receiver twice. A line with digits that is no booking line is listed with
its reason and the failing cell (`noUnit`, `unknownUnit` "MIN", `invalidHours`
"6,2x", `ambiguousHours` "7.500", `invalidReceiver`, `subtotalLine`) in the shared
problem list below the periods; lines without any digit (headings) are ignored
(`import-problems.md`). A file **without any readable booking line** (empty, or
only unreadable lines) is said too (`noBookingLines`); when no file of its period
has one, the period does nothing - not even "Replace" removes hours there (`idle`,
`noBookingLines`; the preview says "Sie bleiben – es wurde keine Buchungszeile
gelesen, also wird nichts ersetzt."). Only lines read from SAP may replace hours;
lines that net to 0 (a booking and its cancellation) are read lines and may.
Same-named files from different folders stay apart and are shown with their folder
("2024-01/Buchungen.txt"; `mergeReadFiles`, `import-problems.md`). With two or more files every period's row (compact list) or
block ends with a quiet trash button "Datei aus diesem Import entfernen" that takes
its file(s) out before taking over (all files of a period that add up, the tooltip
names them), and "Dateien hinzufügen…" adds more (they take the replace / keep
choice of the others). Fictitious samples:
`src/shared/demo/demoSapBookings.ts`.

## Matching a receiver

- Lines of the same receiver are **netted** (corrections included). A total of 0 or
  less cannot be entered (stored hours are never negative): listed under "Good to
  know".
- **Receivers with sub-positions** (they belong to a kind of Settings >
  Sub-positions, by default "AF" / "MAF"): the project by its number before the
  first dot (with or without "M"), the sub-position by the **ending**. A missing
  sub-position is created - named like the list entry with that ending (else any
  list's), else the ending itself (`listNameForEnding`; such a number-only name can
  be repaired later in Settings > Sub-positions). A **new project gets only the
  sub-positions booked** - no other entries of its list. A project that still holds
  the full receiver matches as a whole.
- **Other receivers** (offers, EN, cost centers): by the whole code, with or without
  a leading "M". When **several projects share a receiver** (meetings and training
  on one cost center), the project whose name the booking text contains wins (the
  SAP Booking screen appends the name for such categories); else the first active one.
- **Spelling:** one project, several spellings over time - see "Spellings in SAP"
  below.
- An **archived** project that gets hours becomes active.
- **New projects** are active, in the category of the user's other offer / execution
  projects (like the project list import), a cost center for a number only, else
  "Other". Execution ones get only the sub-positions booked (see above).

## Spellings in SAP

SAP changed how it writes receivers (AG100123 until 03/2025, MAG100123 since
04/2025; AF/MAF alike). It is one project; the project remembers which spelling SAP
had from when (`Project.spellings`, docs/features/projects.md "Spellings in SAP").

- **Facts:** every receiver in a file is a fact "in month M SAP wrote X" for its
  project. The month of a file is its period's month; a calendar week counts in the
  month of its **Thursday** (`periodMonth`). Only files that are counted (not skipped,
  not empty) give facts; the files are read in any order.
- **Learning** (`learnSpellings` in `src/shared/projects/spellingFacts.ts`): the
  facts are grouped into runs of one spelling, oldest first; each run applies from
  its first month, the first one from the beginning. Months the files do not cover
  keep what the project had (a change set by hand outside the files stays; one inside
  moves to where SAP shows it).
  - **The newest still becomes the receiver, as before**: when the files are the
    newest the project has (no hours after the last file's period), the newest
    spelling becomes the project's `code`.
  - When the project **has hours after the files**, those were booked with its
    current receiver: it stays and applies again from the month after the files.
  - A project without a history and a single spelling in the files: the old receiver
    is kept before it only when the files' spelling is the "M" one (the changeover
    added the "M"); else the files' spelling applies from the beginning
    (`isMSpellingOf` as the tie-break).
  - In one month the later fact wins. Month granularity: a change in the middle of a
    month cannot be expressed.
- **The rows** say what taking over changes (`spellingNote`): "neue Schreibweise ab
  Monat - Y bleibt für Vormonat und früher" (the receiver changes; without a month
  "bei dir Y - wird wie in SAP geschrieben"), "frühere Schreibweise Y bis
  Monat wird gemerkt" (an older spelling is added).
- **Booking records** of a period use the spelling of that period's month
  (`targetLines`, see booking-logic.md).
- **New projects** from files with both spellings get both (`newProjectSpellings`),
  their receiver the newest.
- The **project list import** leaves the spellings alone.

### Only learn the spellings

For files imported before this feature (the old import kept only the newest
spelling): drop the same files again. When the plan would change a project's
spellings and every file has a period (`plan.learnable`), a banner above the footer
offers **Nur die Schreibweisen lernen** / **Only learn the spellings**
(`SapLearnSpellings.tsx`). When every period is already known (imported before /
skipped with Keep) it is the main action: "Diese 23 Dateien sind schon übernommen
(KW 27 2024 – Dezember 2024). An den Stunden ändert sich nichts." with a primary button; otherwise a hint and a secondary
button next to the normal take-over. It changes **only** the projects' spellings
(and with them maybe the receiver) - no hour, booking record, project or
sub-position else (`withLearnedSpellings` = `withSpellings` in `spellings.ts`; data
action `learnSapSpellings`, its own undo step, toast "Schreibweisen für 1 Projekt
gelernt. Die Stunden sind gleich geblieben." with Undo).

## Spreading the hours

- **The week parts** are the Timesheet's: a month's week segments (a week cut by the
  month end is two parts in two months), or for a calendar week its one part (two
  when it spans two months).
- Each receiver's total is spread **in proportion to each part's worked hours (Ist)**,
  so every project has about the same share in every week. **No hundredth is lost:**
  every part gets its share rounded down, the hundredths left go to the largest
  remainders (ties: the earlier part) - every row adds up exactly to its SAP total,
  the same input always gives the same result (`spreadHc`).
- No worked hours in the whole period: spread by the parts' **target hours** (and
  said in the table header); no target either: by days. A part with 0 worked hours
  gets 0 while others have some.
- The hours are stored as **week-level hours** under each part's start
  (`weekAllocations`), added to a row of the same target that is already there.

## "The period" (what Replace removes)

- **Month:** the day hours of every day of the month, and the week-level hours of the
  week parts that start in the month. The other month's part of a split week is not
  touched (it belongs to that month).
- **Week:** the day hours of its seven days (Monday-Sunday, also those in the
  neighbouring month) and the week-level hours of its one or two parts.
- Replace removes the hours of **all** projects in the period (also those SAP does
  not mention); Keep leaves them. Clock times, absences and notes are never touched.
- Periods are applied in date order; files of the same period add up first; two
  different periods may not share a day - except a **week at a month's edge**
  (`edges.ts`): a week of the import that reaches over the month's first or last day
  keeps those days; the month's range and week parts are the rest of the month
  (`SapFilePlan.range` / `segments`, the weeks in `edgeWeeks`). Its existing hours,
  "Replace", the spread, "imported before" and its booking record all use that rest
  (record "Oktober 2021" from 4 to 31 Oct), so booked state and taking back stay
  apart from the week's record. The same holds for a week **booked before**: a
  stored booking record of one calendar week (Monday-Sunday, not a correction)
  reaching over the month's edge keeps its days when the month comes in a later
  import (`stored: true` in `edgeWeeks`) - the same result as importing both
  together, for Replace and Keep, and a re-import of the month alone is recognised.
  A week inside the month, two months or two weeks on the same days stay refused.

## "Mark as booked in SAP"

Per period one booking record (`bookings.json`) with the period's label, the files'
document numbers, one line per target and items per week part (`scope: 'week'`), so
the SAP Booking screen shows the
period as booked and its history lists it. With Replace, an **earlier import of the
same booking** (see "Imported before") is replaced: its record and the corrections
that go with it are removed, no correction is written. Whatever else is still booked
in the period (marked by hand with other hours or another document number, or a
record reaching beyond the period) is taken back by a **correcting record** (only
negative items, like "Accept the current values") that names those records
(`corrects`), so the booked hours equal SAP's exactly; taking one of them back later
takes the correction back too. Unticked: no records.

## Imported before

Imported before is decided **per document** (`earlierImports` in `reimport.ts`): a
booking record (not a correction) with exactly the period's dates and

- for a file with a document number: that number on the record;
- for a record without a number (older imports): the same hours per project /
  sub-position as the file - or as all files of the period together;
- a file without a number (pasted supplement) is never taken for a record that has
  a number, even with equal hours.

The preview says so quietly: "schon importiert" under the period in the compact
list, and in a block's "Gut zu wissen":

- **Replace** (default): "Schon importiert - die frühere Übernahme dieses Zeitraums
  wird ersetzt, ohne Korrekturbuchung." The records found are replaced; the period
  is booked with all its documents.
- **Keep**: only the documents imported before add nothing (`known` on their
  source: "Schon importiert, bleibt: …. Nur die neuen Belege daneben werden
  übernommen."); a **new document** next to them is taken over and its record names
  only it. When every document is known the period is **skipped** - nothing is
  added, nothing is booked (`skipped`; "mit „Behalten" bleibt dieser Zeitraum, wie
  er ist; nichts wird doppelt eingetragen."). When every period is skipped the
  button reads "Nichts zu übernehmen".

## Code

- Pure logic (`src/shared/importers/sapBookings/`): `parse.ts` (`parseSapBookings`,
  `parseSapHours`), `guess.ts` (the file name: period incl. "YYYY-MM_KWnn",
  document number; the suggestion `guessPeriod`), `period.ts` (periods in texts,
  range, week parts), `documents.ts` (same document twice: `documentIssues`),
  `groups.ts` (files of one period, overlaps, document numbers),
  `edges.ts` (a week at a month's edge - of the import or booked before - keeps its
  days: `monthEdges`; + `edges.test.ts`),
  `receivers.ts`
  (`receiverKey`, `lineKey`, lookups, `split`, `resolver`), `match.ts`
  (`matchReceivers`), `spellings.ts` (`periodMonth`, the spelling facts per project,
  `spellingChanges`, `spellingNote`, `withSpellings`; + `spellings.test.ts`), `spread.ts`
  (`spreadHc`, `segmentWeights`), `plan.ts` (`planSapBookings`: the whole import),
  `planPeriod.ts` (one period: `planPeriod`, `netByReceiver`), `existingHours.ts`
  (`existingRows`), `reimport.ts` (`earlierImports`: imported before, per document),
  `applyProjects.ts`, `apply.ts` (`applySapBookingsPlan`, `withoutPeriodHours`),
  `types.ts`, `planTypes.ts`; tests `parse.test.ts`, `spread.test.ts`,
  `plan.test.ts`, `existing.test.ts`, `apply.test.ts`, `oldYears.test.ts`,
  `reimport.test.ts`, `documents.test.ts` (empty files, copies, conflicts, Keep per
  document, subtotal lines, "7.500") with
  `sapTestData.ts`. The problem list: `problems/fromSapBookings.ts`
  (`sapBookingsImportProblems`).
- Files: IPC `pickTextFiles` (filter "Text" = `.txt`, `.xls`, no limit), decoded in
  main; a drop takes up to 400 (`MAX_TEXT_FILES`).
- Data action: `importSapBookings` (`src/renderer/data/actions/sapBookingsActions.ts`,
  undo label `importSapBookings`) - planned on the current data inside the commit.
- Data action `learnSapSpellings` (same file, undo label `learnSapSpellings`): only
  the spellings.
- UI: `src/renderer/features/importer/sapBookings/` (the banner
  `SapLearnSpellings.tsx`), state `state/sapBookingsUi.ts`,
  commands `useSapBookingsCommands.ts`, small decisions `logic/sapBookingsModel.ts`
  (+ `sapBookingsLogic.test.ts`), many files `logic/sapBookingsMany.ts` (+
  `sapBookingsMany.test.ts`). Texts: `i18n/*/sapBookings.ts`,
  `i18n/*/sapBookingsMany.ts`.
