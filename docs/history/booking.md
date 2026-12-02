# Booking - decision history

## 2026-11-14 - Custom range title in the UI range style; profile note

The screen title of a custom range used the SAP label ("KW41-45 2026",
"21.08.2026-25.08.2026"). It now follows the UI range rule ("Week 41 – 45 2026",
"21 – 25 Aug 2026", `logic/periodTitle.ts`); both name a range the same way through
`customRangeShape` in `@shared/booking`, and the SAP label itself is unchanged. Day,
week and month titles stay the booking label. The screen also shows `ProfileGapNote`
("Open profile") when the profile misses something the copied lines use - quiet, not
an attention banner, because it does not block booking.

## 2026-11-13 - Custom whole-month periods shift by months

`shiftPeriod` on a custom range of whole calendar months (e.g. Oct-Nov) moves to the
next whole months (Dec-Jan) instead of by the day count (61 days), which would land
on odd dates. Other custom ranges shift by their own length.

## 2026-11-13 - Unknown projects are left out of the booking table

Allocations to a project id that no longer exists produce an `unknownProject` warning
and are excluded from lines and items (there is no receiver to book to). Lines with
an empty code are kept and warned as `missingCode`, so the user sees the hours.

## 2026-11-13 - "Booked more than allocated" only with onlyUnbooked

The warning is produced only in the "only unbooked" mode, where the subtraction
happens. In full mode the table simply shows the current allocations; the per-day
`changed` status (`dayBookingStatus`) shows the difference in both modes.

## 2026-11-13 - dayBookingStatus takes an optional date

The day status needs the date to look up bookings even when the day entry was
deleted after booking. Signature: `dayBookingStatus(entry, index, date = entry?.date)`.
A per-date view of the index is cached in a WeakMap per index object, so the index
must be treated as immutable (rebuild it with `bookedIndex` after changes).

## 2026-11-13 - Week labels use unpadded week numbers

`KW34`, `KW5` (not `KW05`), matching how the period is usually written in SAP texts.
Custom multi-week ranges across ISO years are labelled `KW52 2026-KW1 2027`.

## 2026-11-13 - Week-level hours are dated on the segment start

The owner wants to assign hours to a project for a whole week without choosing a
day, and such hours must not be spread over the days. They are stored per **week
segment** (the days of an ISO week inside one calendar month - a week spanning two
months has two segments) under the segment's first date. For bookings and
statistics they count as **dated on the segment start**: a booking period includes a
segment's week-level hours exactly when it contains that date. Booked items of
week-level hours carry `scope: 'week'`, so they are tracked apart from a day
allocation of the same project on the same date (old records without a scope are day
allocations). Unassigned hours of a booking period are computed per segment (worked
minus day allocations minus the segment's week-level hours), so week-level hours
fill the rest of the days they belong to. Considered: spreading them over the days
(rejected by the owner), dating them on the Thursday or the last day (rejected: the
start date is the stored key, and a month always contains the start of each of its
segments).

## 2026-11-13 - Booking screen: decisions

- **"Accept the current values" writes a correcting record, not an edit.** Records
  stay snapshots of what was entered in SAP; the correction is a separate record with
  negative items (no new field, so no data format change - `isCorrectionRecord`
  recognises it). Taking back the original record also takes back the corrections
  made for it later (`dependentCorrections`), otherwise the booked sum would go below
  zero and more than the assigned hours would show up as "to book".
- **"Mark as booked" always records only the hours not booked yet**, also when the
  switch "Only hours not booked yet" is off (the table then shows booked hours too).
  Recording the whole table would book those hours twice; the confirmation says so.
- **The text override replaces the whole text of every line**, including the
  " - <project name>" suffix of cost-center items (as in the old Excel, where the
  typed text was used as it is). The hint below the field says which rule applies.
- **The table shows cells exactly as copied** (`bookingCell`, SAP decimal separator
  also in the English UI), so what the user sees is what lands in SAP.
- **The screen chooses the period anew each time it opens** (latest month with
  unbooked hours, or what the Timesheet asked for) and resets the switch and the text
  override; a booking is a short task, a stale period or a forgotten override would
  be more confusing than helpful.
- **Over-assignment is reported per week segment** (as in the Timesheet's week lines
  and month panel), not per day.
- **Custom range dates sit in the page header**, not the top bar: in German at
  1100 px two date fields next to the period kinds pushed the status chips out.
- **Record timestamps are local time without a zone** ("2026-11-13T16:05:00"), as the
  demo data already did; timestamps with a zone are converted for display.

## 2026-11-14 - Fixes from the full app test

- **Screen language vs. SAP language.** The heading, the top-bar name, dialogs and
  toasts now use the UI language (`usePeriodTitle`); only the booking text and the
  copied lines use the SAP period language. Before, the German UI showed "October
  2026" as heading when English was chosen for SAP, which read as a translation miss.
  The top-bar tooltip "the period as it appears in the SAP text" was removed with it.
  History rows keep showing the stored label (it is part of the record).
- **Column widths at 1024 px.** Codes and numbers shrink to their content (`width: 1%`)
  and Name and Text share the rest; in a narrow card (`@container`, below 60rem) the
  headers may wrap and the column copy button goes below its label. That frees about
  90 px, enough for all eight German columns at 1024 px without a sideways scrollbar,
  and every demo row stays on one line at 1024 and 1280. The copy buttons are 22 px
  instead of 26 px. A code longer than 20 characters may wrap (min 11rem) instead of
  pushing the table wider; at 1024 px a 40-character cost center then takes three
  lines, at 1280 px two.
- **Only short columns chosen:** the table no longer fills the card (`width: auto`
  without the 1 % widths, which would stretch it again), and with Quantity as the first
  column the "Total" label shares the sum's cell (before, `colSpan={0}` added a stray
  cell and pushed the sum to the far edge).
- **History rows** expand on a click anywhere on the row head, like booking table rows;
  the chevron stays the keyboard control. In a narrow list (`@container`, below 56rem)
  the two buttons move to a second line instead of running past the card.
- **Lines without a receiver** can still be marked as booked (owner decision), but the
  confirmation now says how many lines and which projects SAP cannot take.
- **Nothing to book:** with 0 h on projects (or everything booked) the empty state
  replaces the table, and the text field and both actions are not shown - that already
  was the behaviour, so nothing changed here.
- **Header row in English:** checked, not changed: the copied header row uses the
  table's labels in the UI language (English UI: "Sending cost center", ...). The docs
  said "English column labels" (booking-logic.md) and "SAP column labels" (booking.md);
  both now describe what the code does.

## 2026-11-14 - Calmer figures, share in percent, the screen looks as it was left

Owner feedback: "It must be intuitive and logical by itself." He books by hand and
checks it himself; the booking status per week matters little to him.

- **Share on projects in percent** under On projects ("36.52 h 45 %"), number only,
  like the Timesheet's week line ("70 %"); the label above already says what it is.
- **Already booked / To book now only when something is booked.** With nothing booked
  the three figures were the same number three times. Then On projects alone is shown
  and becomes the prominent figure (Worked | On projects | Rest). The attention items
  (over-assigned, changed after booking) are unchanged. Values are unchanged too: On
  projects is still `allocatedHc`, To book now still the table total.
- **Looks as it was left.** Before, every visit picked the period anew and reset the
  switch, text and expanded rows - coming back from a day in the Timesheet lost the
  place. Now the screen state (incl. the scroll position of the content area) stays in
  memory for the session; only the first visit picks the period, and a link that asks
  for a period (Book October) starts that period from the top with the defaults.
  The scroll position is read when the screen is left (in the navigation snapshot), not
  from scroll events: in a hidden or busy window those can arrive after the screen is
  gone, which in the test kept an older position.

## 2026-11-25 - Document number (Belegnummer) on booking records

The owner wants to note the SAP document number of a booking to find it in SAP later.
It is an optional text on the record (`documentNo`), not a number: the import of old
SAP bookings stores two numbers of one period as "123456789, 123456790", and SAP
numbers may have leading zeros. "Mark as booked" stays a plain `confirm()` with one
small optional field inside (the typed text is read after confirming) instead of a
new dialog. The history shows it under the period and lets it be added or edited
later in place (one undo step). The Timesheet's booked dot names it in its tooltip
("Gebucht 4 h · Beleg 123456789"), looked up per booked cell from an index built
once per bookings document.

## 2026-11-26 - Corrections know what they correct; take back per period; history by period

The owner took back "Oktober 2026" to book it again and it stayed booked. Cause: the
SAP bookings import, run again for a booked month, wrote a correction C (= minus the
old record A) and the new record B in the same second; taking a record back took the
corrections created "at or after" it, so taking back B removed C as well and A
counted again. Taking back A left B.

- **Links instead of timestamps.** A correction stores the ids of the records it
  lowers (`corrects`). Older ones fall back to "records created strictly before it
  that touch its items" - this alone already fixes the same-second case.
- **Partly linked corrections are reduced, not removed.** A correction for two hand
  bookings stays for the one that remains; removing it would make that one count
  twice next to the import, keeping it whole would un-book the other's share.
- **Take back is period-aware.** The question only mentions other bookings when they
  would still count as booked afterwards (a booking already corrected away is not
  worth a sentence), and the "take back all" box is ticked: the owner's aim is
  "this period is not booked any more". "All" = records whose period lies inside the
  record's period; records reaching beyond it stay (they would un-book other months).
- **History newest period first** (end, start, then marked): imported old years were
  listed in the order they were marked, i.e. all on one day in file order.
- **Repair of the import's twins on load** instead of a format migration: the field is
  optional, the repair is pure and repeatable and changes no booked hours, so no
  version bump and no extra backup (the day's start-up backup has the old file).
  Only older-style corrections (no `corrects`) that exactly cancel one earlier record
  of the same dates are removed with it; a hand "Accept the current values" that
  happens to cancel a whole record is removed too - it nets to 0 as well.

## 2026-11-27 - Taking back never raises what is booked; unknown projects; future days

From two independent reviews of 0.5.2:

- **One pool for a take-back.** Each linked correction was reduced by the full hours
  of the record taken back, so with two corrections the same hours lifted both (book
  2 h, then 8 h more, lower twice, take back the 2 h: 6 h booked became 8 h). Now the
  positive hours of each record taken back are one pool per key that the corrections
  draw from in order. Invariant tested over generated sequences: taking back a
  positive booking never increases what stays booked. What the pool cannot cover
  stays on the correction (conservative: it never raises the booked total), also
  when none of its records is left.
- **Hours on projects that no longer exist** were left out of the table silently and
  a period with only such hours said "Everything in this period is booked". They are
  now an attention banner, the empty state says "Nothing here can be booked" and the
  period state stays "partly booked".
- **Future days count like in the Timesheet.** `periodTotals` left days after today
  out of the rest but not out of Worked, so a planned whole day of training made
  Worked = Assigned + Rest false and disagreed with the month panel. The rest now
  counts every day of the period, like `summarizeSegment` (Insights follows, it uses
  the same function).

## 2026-11-30 - "Copy for SAP": exactly SAP's seven columns

The owner's paste into SAP was shifted by one column: the copy started with the
project name, which is not a column of SAP's entry grid. SAP (and the old booking
workbook, which copies exactly these cells) expects Sendestelle, SL-ST-Art,
Empfänger-PSP-Element, Menge gesamt, ME, Personalnummer, Text.

- The copy now always has these seven columns in this order; the name stays in the
  on-screen table (for orientation) and can still be copied alone from its column
  button. Stored settings lose "name" on load (`normalizeCopyColumns`); the default no
  longer lists it.
- **The per-column choice stays**, but a column switched off is copied as an **empty
  cell** instead of being left out, so the paste can never shift again. Kept rather
  than removed: it costs nothing, older settings keep their meaning, and it allows
  leaving a cell for SAP or for typing by hand. Removing it would have needed a
  settings migration for no gain. The switched-off column is hidden in the booking
  table and shown as "(empty)" in the Settings preview.
- The header row uses SAP's own titles in every UI language (it goes into SAP); the
  German UI labels the table with the same titles (they replace the short field names
  "SendStelle", "SLstArt", "Menge", "PersNr"). English UI labels stay English.
- With the name always first, the table's "compact" layout (no Name, no Text) and the
  total cell for "Quantity as the first column" could no longer occur and were removed.

## 2026-12-02 - The receiver of then; a period across a change of spelling (Y5)

With spellings of a receiver over time (projects.md "Spellings in SAP"), a booking
line uses the spelling of its hours' month. A month or week period has one spelling;
a free range across the change is split into **one line per spelling** (each with
`spellingRange` and only its own items) instead of one line with a spelling that is
wrong for part of it - SAP needs the right receiver per booking line. The table's
line key gets "@" + the part's start so both lines can be expanded and copied on
their own. A receiver other than today's is marked (dotted underline + tooltip) so
the owner is not surprised to see the old spelling. Assumption to confirm with SAP:
an old month is booked with the old spelling.
