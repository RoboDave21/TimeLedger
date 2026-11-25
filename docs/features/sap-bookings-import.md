# SAP bookings import

The owner books his hours in SAP by hand, once a month (others once a week). SAP's
list of what was booked has no days and no weeks - only one total per receiver.
Import > **SAP bookings** ("SAP-Buchungen") reads that list, asks which month or week
it was booked for, and puts the hours into TimeLedger as week-level hours ("Whole
week" / "Ganze Woche"), spread over the weeks by the worked hours. Approved sketch:
`docs/design/import-and-subpositions/s3-sapbookings.png`. Decisions:
`docs/history/import.md` (2026-11-23).

## In plain language

1. **Choose files...** ("Dateien auswählen...", several at once - each file is its own
   period), **drop them onto the card** (drag and drop, see
   `sap-statement-check.md` "Drag and drop") or **Paste text instead**. `.TXT` and `.XLS` (SAP saves the same text
   under both names); UTF-16 with byte order mark, UTF-8 or Windows-1252.
2. Per file a block: the file name with "9 lines · 114.00 h", then
   - **Booked for** ("Gebucht für"): *Month* or *Calendar week*, the month (or week
     number) and the year. Always asked; prefilled when the file name
     (`Buchungen_2026-09`, `Okt_2026`, `KW37_2026`) or else the booking texts
     ("Muster: September 2026", "Gesamtstunden November 2016", "KW34 August 2026")
     name one, with "recognised from the file name - please check". Nothing
     recognised: "not recognised - please choose", and nothing can be taken over
     until a period is chosen. Switching month <-> week keeps the place (the week of
     the month's first Thursday; the month of the week's Thursday). A week that spans
     two months says so. Two files on the same days: red sentence, nothing can be
     taken over.
   - **Without project** ("Ohne Projekt"): receivers TimeLedger does not know, per
     project number: hours, **Create project** (default; a name field, empty = the
     receiver is the name; execution projects "mit Unterposition Plant design") or
     **Skip** ("these 7.50 h do not go into TimeLedger"). The choice holds for every
     file of the import.
   - **Already entered** ("Schon eingetragen"): "In October 2026 there are already
     155.42 h on projects." with **Replace with SAP** (default, the owner: SAP wins) -
     "These 155.42 h go; SAP's hours take their place." - or **Keep** - "They stay;
     SAP's hours are added on top."
   - **Good to know**: correction lines ("1 correction line with negative hours -
     netted per receiver"), receivers that add up to 0 or less ("nothing to enter"),
     lines that are not booking lines (by line number), a personnel number other than
     the one in Settings > Profile.
   - **How the hours go into the weeks** (table): one row per project · sub-position
     with its receiver and what happens to it (*new*, *new sub-position*, *archived,
     becomes active*, "yours was MAF100900 - takes the SAP spelling", "SAP writes ... -
     stays, it has later hours"); one column per week part ("Week 40", "1 - 4 Oct");
     the SAP total set apart. With *Keep* the hours already entered follow as quiet
     rows ("already entered, stays"). Sums: **On projects**, **Worked** (Ist),
     **Rest, stays on cost center**. A week part with more on projects than worked
     gets the filled red badge ("0.36 over") and a sentence why under the table
     (kept hours -> balance in the Timesheet or choose Replace; otherwise SAP has
     more than the worked hours there).
3. Footer: **Mark as booked in SAP** ("Als in SAP gebucht markieren", ticked) and one
   button **Take over 106.50 h** ("106,50 h übernehmen"). Everything is **one undo
   step**; a toast with Undo, then a note "106.50 h from SAP are in the Timesheet now"
   with **Open in Timesheet** (first day of the earliest period), hidden after undo.

## The file format

Tab-separated, one line per receiver: line number (`0001`), two org numbers,
**receiver** (PSP element `AG100100.010`, `MAG100100.010`, `AF100300.3.00.07`,
`AF100300.3.00.05.02`, `EN...`, or a cost center), **hours** (right-aligned, German:
`30`, `42,500`, `1.234,5`; a minus in front or behind for a correction), **unit**
(`H`, older files `STD`), personnel number, the **free booking text**, an EUR amount,
`EUR`, a number. CRLF, blank lines at the end. The columns are found from the unit
(hours right before it, receiver before them), so an extra or missing column in front
does not matter. More than two decimals are rounded half up. Fictitious samples:
`src/shared/demo/demoSapBookings.ts`.

## Matching a receiver

- Lines of the same receiver are **netted** (corrections included). A total of 0 or
  less cannot be entered (stored hours are never negative): listed under "Good to
  know".
- **Receivers with sub-positions** (they belong to a kind of Settings >
  Sub-positions, by default "AF" / "MAF"): the project by its number before the
  first dot (with or without "M"), the sub-position by the **ending**. A missing
  sub-position is created - named like the kind's default sub-position with that
  ending (else any kind's), else the ending itself. A new project gets its kind's
  defaults plus the endings booked. A project that still holds the full receiver matches as a
  whole.
- **Other receivers** (offers, EN, cost centers): by the whole code, with or without
  a leading "M". When **several projects share a receiver** (meetings and training
  on one cost center), the project whose name the booking text contains wins (the
  SAP Booking screen appends the name for such categories); else the first active one.
- **Spelling:** the newest file wins. A project stored as `MAG...` gets `AG...` when
  SAP writes it so (and vice versa) - unless the project has hours after that file's
  period (then those were booked with its current spelling and it stays; the row
  says so).
- An **archived** project that gets hours becomes active.
- **New projects** are active, in the category of the user's other offer / execution
  projects (like the project list import), a cost center for a number only, else
  "Other". Execution ones get the default sub-positions plus the endings booked.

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
- Files are applied in date order; two files may not share a day.

## "Mark as booked in SAP"

Per file one booking record (`bookings.json`) with the period's label, one line per
target and items per week part (`scope: 'week'`), so the SAP Booking screen shows the
period as booked and its history lists it. With Replace, what was booked before in
the period is taken back by a **correcting record** (only negative items, like
"Accept the current values"), so the booked hours equal SAP's exactly; taking back
the older record later takes the correction back too. Unticked: no records.

## Code

- Pure logic (`src/shared/importers/sapBookings/`): `parse.ts` (`parseSapBookings`,
  `parseSapHours`), `period.ts` (suggestion, range, week parts), `receivers.ts`
  (`receiverKey`, `lineKey`, lookups), `match.ts` (`matchReceivers`), `spread.ts`
  (`spreadHc`, `segmentWeights`), `plan.ts` (`planSapBookings`, `existingRows`),
  `applyProjects.ts`, `apply.ts` (`applySapBookingsPlan`, `withoutPeriodHours`),
  `types.ts`; tests `parse.test.ts`, `spread.test.ts`, `plan.test.ts`,
  `existing.test.ts`, `apply.test.ts` with `sapTestData.ts`.
- Files: IPC `pickTextFiles` (filter "Text" = `.txt`, `.xls`), decoded in main.
- Data action: `importSapBookings` (`src/renderer/data/actions/sapBookingsActions.ts`,
  undo label `importSapBookings`) - planned on the current data inside the commit.
- UI: `src/renderer/features/importer/sapBookings/`, state `state/sapBookingsUi.ts`,
  commands `useSapBookingsCommands.ts`, small decisions `logic/sapBookingsModel.ts`
  (+ `sapBookingsLogic.test.ts`). Texts: `i18n/*/sapBookings.ts`.
