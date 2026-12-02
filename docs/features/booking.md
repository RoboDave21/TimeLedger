# SAP Booking screen

The screen where the hours assigned in the Timesheet become SAP lines: pick a period,
see exactly the lines that go into SAP, copy them, and tick the period off once they
are entered. The rules behind every number (periods, labels, what counts as booked,
the copied format) are in `docs/features/booking-logic.md`. Code:
`src/renderer/features/booking/`. Decisions: `docs/history/booking.md`.

## What the user sees

- **Top bar:** Month (default) / Week / Day / Custom range, previous / next, and the
  period's name in the **UI language** ("November 2026", "KW46 November 2026",
  "21.08.2026"; `usePeriodTitle` = `periodLabel` with the UI language). A custom range
  is written like every range in the UI: "Oktober – November 2026", "Week 41 – 45 2026",
  "21 – 25 Aug 2026" (`logic/periodTitle.ts`; the SAP text keeps "KW41-45 2026").
  Below 1280 px
  window width the name is hidden there (the page heading shows it).
- **Which language where:** everything on the screen (heading, top bar, dialogs,
  toasts, accessible names) uses the UI language. Only the booking text and what is
  copied to SAP use the SAP period language from Settings
  (`settings.booking.periodLanguage`, `model.table.periodLabel`), e.g. "Doe: October
  2026" in the German UI when English is chosen there. The history shows each record's
  stored label, i.e. the SAP text's period as it was booked.
  Switching the kind stays near the same dates: today if the period contains it,
  otherwise the period's first day; a custom range starts as the current range.
- **Which period opens:** the first time in a session the screen picks the most
  recent month that has hours on projects not booked yet (the current month if there
  is none; later months are ignored). After that it **looks as it was left**: coming
  back from any screen (sidebar, Ctrl+2, Back, "Back to Booking") shows the same
  period, the same expanded rows, switch and text, and the same scroll position (kept
  in memory for the session, not saved). Back / Forward return to the state the screen
  had at that point of the history. From the Timesheet, **Book October** opens that
  month and **Book this week** (week menu) opens that ISO week
  (`goTo('booking', { date, periodKind: 'week' })`); such a link starts from the top
  with the switch on and no text override.
- **Header:** the period's name (UI language) as heading with its booking state (Not booked / Partly
  booked / Booked / Changed after booking), the dates ("1 – 30 Nov 2026", shared rule
  `fmt.dateRange`; for a custom range: From / To
  fields instead) and the **Posting date** (last day of the period, "30.11.2026" as
  SAP expects it) with a copy button.
- **Figures** in one row, each labelled: Worked, On projects with its share of Worked
  as a percentage ("36.52 h 45 %", `fmt.percent`), Rest (stays on the cost center -
  neutral, never a warning). **Already booked** and the prominent **To book now** (the
  table total) appear only when something in the period is already booked; otherwise
  the three would be the same number, so On projects alone is shown and is the
  prominent figure. With the switch off the last one reads **In the table** ("booked
  hours included").
- **Things that need attention** (only when they exist, above the table):
  - *More hours assigned than worked* - the danger banner names each week with the
    filled "0.5 over" badge and a link to the Timesheet. Copying stays possible; the
    "Mark as booked" confirmation repeats the warning.
  - *Project without a receiver* - one banner per project, with **Edit project**
    (`ProjectFormDialog`).
  - *Hours on a project that no longer exists* - hours on a deleted project or on a
    sub-position the project no longer has (warning `unknownProject`; left out of the
    table, SAP has no receiver for them): one line per target ("3.00 h on a deleted
    project", "1.00 h on a deleted sub-position of "Alpha"") and **Show in Timesheet**
    (`attention/UnknownTargetsBanner.tsx`).
  - *Changed after booking* - per project and date (or whole week) the booked value,
    the current value and the difference, the sentence that SAP needs a manual
    correction, and **Accept the current values**: it records a correcting booking
    (negative hours, `createCorrectionRecord`) so TimeLedger and SAP agree again once
    SAP has been corrected. One undo step.
- **Profile note:** when profile fields that end up in the copied lines are empty
  (e.g. the last name - the text would start with ":"), one quiet line names them with
  **Open profile** (Settings > Profile). Booking stays possible (`ProfileGapNote`).
- **Quiet notes:** when the period cuts through a week segment with whole-week hours
  (typical for a day, possible for a custom range) one line names the week, its hours
  and the day they are counted on - "in this table" or "booked with the period that
  contains that day". When the period reaches into today or the future: "hours may
  still change".
- **The booking table** - the project name (for orientation; **not copied**), then
  the SAP columns "Copy for SAP" fills, in SAP order, labelled in the UI language
  (German uses SAP's own column titles "Sendestelle", "SL-ST-Art",
  "Empfänger-PSP-Element", "Menge gesamt", "ME", "Personalnummer"; English uses
  "Sending cost center", "Activity type", "Receiver", "Hours", "Unit", "Personnel
  no."), cells formatted with the SAP decimal separator (even in the English UI), one
  row per project, plus the total. **"Copy for SAP" always copies SAP's seven columns**
  in SAP's order, without the name; a column switched off in Settings is not shown here
  and is copied as an empty cell, so the paste lines up with SAP's grid. The optional
  header row has SAP's titles in every UI language (see `booking-logic.md`).
  **Column widths:** codes and numbers take only the room they need, Name and Text
  share the rest (they wrap, codes stay on one line). In a narrow card (below about
  960 px, i.e. a small window) the column headers may wrap and the copy button moves
  below its label, so all columns fit at 1024 px without scrolling sideways. A code
  longer than 20 characters may wrap too. The name always comes first, so the total's
  label stands left of the sum.
  **Spelling of then** (projects.md "Spellings in SAP"): the receiver is the
  project's spelling in the period's month. A receiver other than today's has a
  dotted underline and the tooltip "Schreibweise bis September 2026 – heute
  MAF100800.3.00.07" (`table/ReceiverCell.tsx`). A free period across a change gives
  two rows for that target, the name followed by "· bis 30. Sep" / "· ab 1. Okt";
  each row's sources show only its own days.
  **Change format** opens Settings > SAP booking format. Every column header has a
  quiet copy button for just that column (one value per line). A row (click, or its
  chevron button) expands to the days and whole-week entries its hours come from;
  a click on one opens the Timesheet at that date, which then shows a quiet **Back to
  Booking** link in its top bar (also after the attention banners' and the empty
  state's Timesheet links). A missing receiver shows a
  "missing" badge in its cell.
- **Only hours not booked yet** (on by default) subtracts what is already booked.
  When nothing in the period is booked it is disabled with a tooltip saying it makes
  no difference.
- **Text for this booking:** empty = the template from the settings (shown as
  placeholder with the real profile - no sample names; cost-center items get
  " - <project name>" appended). Anything typed
  replaces the text of every line for this export only - without the suffix - and is
  not saved; a reset button returns to the template. The hint below says which rule
  applies.
- **Copy for SAP** (primary) copies the table as tab-separated text (`bookingToTsv`,
  honouring columns, separator and header row) and confirms "Copied 7 lines for SAP".
  If the clipboard cannot be written, a plain translated message says so (never the
  browser's own error text).
- **Mark as booked** asks first (period, number of lines, total; the over-assignment
  warning when there is one; "only the hours not booked yet are recorded" when the
  switch is off; how many lines have no receiver and which projects - SAP cannot take
  them, but marking stays possible) with one small optional field **Belegnummer**
  ("Aus SAP, um diese Buchung dort später wiederzufinden"; `parts/DocumentNoField.tsx`),
  then stores a `BookingRecord` (`createBookingRecord` + `addBookingRecord`, one undo
  step; the typed number trimmed as `documentNo`, nothing when empty) and shows a
  toast with **Undo**. It always
  records only the hours not booked yet, with the text override applied. Disabled
  when nothing is left to book.
- **Empty table:** "No hours on projects in this period" (with **Open Timesheet**),
  "Everything in this period is booked" (turn the switch off to see the table again),
  or - when the only hours left are on projects that no longer exist - "Nothing here
  can be booked" (never "everything booked"; `empty: 'unknownOnly'`). Such hours also
  keep the period's state at "partly booked".
  Then the text field, **Mark as booked** and **Copy for SAP** are not shown at all -
  the empty state is the reason.
- **History:** every booking record, **newest period first** (by the period's end,
  then its start, then when it was marked - imported old years appear in calendar
  order, not in the order they were marked): period (with "Beleg 123456789"
  quietly below it when the record has a document number), *Correction* badge for
  correcting records, when it was marked, lines and total. A click anywhere on the row
  head (or its chevron button, the keyboard control) expands it to the document number
  line - the number with **copy** and **edit**, or **Belegnummer ergänzen** when there
  is none; editing is a small field in place, Enter or leaving it saves (one undo
  step, `setBookingDocumentNo`), Escape cancels, empty removes the number
  (`history/DocumentNoLine.tsx`) - and the stored lines;
  in a small window the two buttons move to a second line of the row. **Copy again** copies the stored lines with the current format settings.
  **Take back this booking** (confirm) removes the record so its hours count as not
  booked again; correcting records made for it are taken back with it, or reduced
  when they also correct other records (the confirmation says so;
  `takeBackRecords`). When other bookings of the same period would still count as
  booked afterwards, the question says so ("1 weitere Buchung für Oktober 2026 bleibt
  bestehen (2 h gebucht).") and offers, ticked, **Alle 2 Buchungen für Oktober 2026
  zurücknehmen** (every record whose period lies inside this one, with their
  corrections; `periodTakeBackIds`, `history/TakeBackAllChoice.tsx`). Either way one
  undo step (`takeBackBookingRecords`), toast with Undo ("2 Buchungen für Oktober
  2026 zurückgenommen"). Afterwards the period shows its hours as not booked, so
  **Mark as booked** with a new document number works again.

Sub-positions (`docs/features/projects.md`): an AF project's hours come as one line
per sub-position - Name "Project · Sub-position" (the sub-position muted), receiver
the full receiver ("AF100001.3.00.07"); expanding, marking as booked, the "changed
after booking" check and "Copy for SAP" all work per line. Hours still on such a
project itself keep their own line with the project number.

## Structure

| Part | Files |
| ---- | ----- |
| Screen, period choice on open | `BookingView.tsx`, `BookingView.module.css` |
| Top-bar period controls | `BookingTopBar.tsx` |
| Header, figures, notes, text field, custom range | `parts/BookingHeader.tsx`, `parts/BookingFigures.tsx`, `parts/PeriodNotes.tsx`, `parts/BookingTextField.tsx`, `parts/CustomRangeFields.tsx`, `parts/parts.module.css` |
| Attention banners | `attention/AttentionList.tsx`, `attention/OverAssignedBanner.tsx`, `attention/UnknownTargetsBanner.tsx`, `attention/DifferencesBanner.tsx`, `attention/Attention.module.css` |
| Table card, table, rows with sources | `table/BookingTableCard.tsx`, `table/BookingTable.tsx`, `table/BookingRow.tsx`, `table/ReceiverCell.tsx` (receiver of then, "· bis / ab" name part), `table/BookingTable.module.css` |
| Period name in the UI language | `usePeriodTitle.ts`, `logic/periodTitle.ts` (+ test) |
| History | `history/BookingHistory.tsx`, `history/HistoryItem.tsx`, `history/DocumentNoLine.tsx` (document number: copy, edit, add), `history/TakeBackAllChoice.tsx` ("take back all bookings of this period" in the question), `history/BookingHistory.module.css` |
| Document number field of "Mark as booked" | `parts/DocumentNoField.tsx` |
| What the buttons do (copy, mark, accept, take back) | `useBookingCommands.ts`, `history/takeBackCommand.ts` (the take-back question), `parts/paragraphs.ts` |
| Model hook (memoised per data change) | `useBookingModel.ts` |
| Pure logic (+ tests) | `logic/bookingModel.ts` (everything shown for a period), `logic/periodNav.ts` (initial period, switching kinds, posting date), `logic/overAssigned.ts`, `logic/lines.ts` (text override, columns, sources, SAP hours), `logic/history.ts` (history entries, timestamps) |
| Shared logic used here (+ tests) | `@shared/booking`: `buildBooking`, `createBookingRecord`, `bookingToTsv`, `bookingColumnToText`, `bookingDifferences`, `createCorrectionRecord`, `takeBackRecords`, `periodTakeBackIds`, `bookedInRange`, `defaultBookingPeriod`, `cutSegmentsWithWeekHours` |

## Where state lives

- **Data** (saved, undoable): booking records in `bookings.json` via
  `addBookingRecord` / `takeBackBookingRecords` / `setBookingDocumentNo`
  (`@renderer/data`). The optional `documentNo` (SAP document number, Belegnummer)
  is also written by the SAP bookings import from the file names; the Timesheet's
  booked cells name it in their tooltip (and so does the week's "Gebucht" label) ("Gebucht 4 h · Beleg 123456789",
  `bookedDocumentNos` in `@shared/booking`). A correcting record
  is an ordinary record whose items are all negative (`isCorrectionRecord`); it names
  the records it corrects (`corrects`).
- **Screen state** (not saved): `state/bookingUi.ts` - period, the switch, the text
  override, expanded table rows and history records, and the scroll position of the
  content area. All of it survives switching screens while the app runs; a link that
  asks for a period resets period, rows, switch, text and scroll. For Back / Forward
  the screen registers a snapshot (`useNavSnapshot`; `snapshotBooking` also reads the
  scroll position at that moment) and applies it from `params.restore`
  (`restoreBooking`); the scroll position is applied after the restored rows are
  drawn (`pendingScroll`).
- Records are timestamped in local time without a time zone ("2026-11-13T16:05:00",
  `localTimestamp`); older timestamps with a zone are shown in local time.
