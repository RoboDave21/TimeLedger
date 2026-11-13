# Timesheet

The main screen: distribute each day's credited hours onto projects, a whole week
at a time, with several weeks visible at once. Code: `src/renderer/features/timesheet/`.
Decisions: `docs/history/timesheet.md`.

## What the user sees

- A vertically scrolling list of **week cards**, oldest at the top. On opening, the
  current week is at the top of the view (earlier weeks above it). More weeks load
  automatically when scrolling near either end; the view does not jump.
- **Top bar:** previous / next week, **Today**, a date field (jump to the week of any
  date), and the **Weekends** switch (`settings.ui.showWeekends`; below 1200 px window
  width the switch is shown without its text, with a tooltip).
- **No projects yet:** a banner explains that projects are needed, with buttons to the
  Projects and Import screens.
- Another screen can ask for a day (`goTo('timesheet', { date })`, e.g. the "To assign"
  chip): the timesheet jumps to that week and briefly highlights the day's column.

### Week card

- **Header:** "Week 46", "9 - 15 Nov 2026", "This week" for the current week; worked /
  target hours, flextime change of the week, flextime balance at the end of the week,
  the status ("x.xx h to assign" amber, "x.xx h over" red, or "All assigned" green), the
  SAP booking state (Booked / Partly booked / Changed after booking), and a menu:
  *Add last week's projects*, *Clear all allocations of this week* (asks first; clock
  times and absences stay), *Book this week* (opens Booking with the Monday).
- **Grid:** label column, one column per day (Mon-Fri; Sat/Sun when the switch is on or
  the day holds data), total column. Columns line up from card to card. Today's column
  is tinted, weekends and holidays have the quiet holiday background, future days are
  muted, the day open in the day panel is outlined.
- **Rows:**
  1. Day header: "Mon 9" with badges (holiday name, absence) and markers (note, problem
     with a tooltip: open interval, overlap, interval ending before it starts, no times
     on a past working day). Click opens the day panel; right-click: Vacation, Sick
     leave, Flextime day, Other paid leave, Clear absence, Open details.
  2. Time: the clock intervals ("07:10-11:42", one line each, home-office icon), or the
     absence / holiday name, or a quiet "Add times" on past working days without data.
     Click opens the day panel with the focus in the times.
  3. Worked: credited hours with the target as a small second value. An info marker
     explains rule effects ("Clocked 9:18, break deducted 0:30, credited 8.80 h"), a
     pen marker a manual override.
  4. To assign: unassigned hours in amber (click: pick a project that gets all of them),
     a quiet check when the day is complete, "x.xx over" in red when over-allocated.
  5. Project rows: one per project with hours in this week (category order, then name),
     plus rows added with "Add project" (kept for the session until they get hours),
     plus quieter **suggested rows** (pinned projects, then projects used in the 3
     previous weeks, at most 8) - only in the current week, future weeks and weeks that
     still have hours to assign. Suggestions can be hidden per week (x button). Row menu:
     *Fill the rest of every day*, *Clear row* (the empty row stays), *Remove row*
     (added rows without hours).
  6. Add project: picker (pinned, recent, by category; search by name or code). The
     new row is focused on today, else on the first day with hours to assign. "Create
     project" in the picker opens the project dialog (`ProjectFormDialog`).

### Hour cells - keyboard

| Keys | Action |
| ---- | ------ |
| type a number, Enter | commit and move one row down (Shift+Enter: up) |
| Tab / Shift+Tab | commit and move right / left (wraps to the next / previous row, then into the next / previous week) |
| Arrow Up / Down | move between rows (into the neighbouring week at the edges, same weekday) |
| Arrow Left / Right | move between days when the text is fully selected or the caret is at the edge (into the neighbouring week, same project if it is there) |
| R or Space, double-click | add the day's remaining unassigned hours to this cell |
| Delete / Backspace | clear the allocation when the value is fully selected |
| Escape | revert what was typed |
| right-click | Fill the rest (R), Clear, Note... |
| Ctrl+Z / Ctrl+Y | undo / redo (handled by the app shell; every change is one step) |

- Values are free decimals ("8", "8,5", "8.25", "7:30"); 0 or empty removes the allocation.
- A focused empty cell shows the day's remaining hours as a faint placeholder.
- Hours on a day without worked hours are allowed and show as "over" in To assign.
- Cells with a note have a small corner mark (tooltip shows the note). Cells booked in
  SAP have a small green dot ("Booked 4.00 h"); amber when the value changed since
  ("Booked 4.00 h, now 5.00 h").

### Day panel (right side, non-modal)

Stays open while other days are clicked; previous / next day buttons (weekends are
skipped while hidden). Sections:

- **Times:** one line per interval (start, end, kind Office / Home office / Paid absence /
  Flextime, note, remove). *Add interval* starts at the previous end (07:30 on an empty
  day) and focuses its start; Enter in the last end field adds the next line. Problems
  are shown under the line; an end before the start is refused with a message.
  *Copy times from previous working day* copies the latest earlier day with times
  (within a month).
- **Absence:** None / Vacation / Sick / Flextime day / Paid leave, optional "only part of
  the day" hours (empty = whole day).
- **Result:** clocked time, outside frame time, break deducted ("taken x of 30 min"),
  credited by the rules, the override field (+ reset), worked, covered by absence,
  target, effect on flextime, assigned, still to assign / over-allocated.
- **Note:** day comment, saved when the field is left.
- **Clear day** (asks first): removes times, absence, override and note; project hours
  are kept (the question says how many).

## How it is built

```
TimesheetView.tsx            window of weeks, top bar, banner, list, day panel
├ TimesheetTopBar.tsx        controls in the top-bar slot
├ state/
│  ├ useWeekScroller.ts      loaded weeks (WeekWindow), load-more sentinels, scrollToDate
│  ├ scrollAnchor.ts         keeps the view in place (manual scroll anchoring)
│  ├ useWindowFigures.ts     flextime balance per week end (one flextimeSeries), weekend data
│  ├ timesheetUi.ts          Zustand UI store: added rows, dismissed suggestions, panel day, flash
│  ├ gridFocus.ts            registry of week layouts + focus movement between cells
│  └ TimesheetMenuProvider.tsx  one shared right-click menu
├ week/
│  ├ WeekCard.tsx            memoised card; registers its layout for keyboard navigation
│  ├ useWeekModel.ts         narrow store subscription (own 7 days + 21 days before)
│  ├ WeekHeader.tsx, WeekMenu.tsx
│  ├ GridRow.tsx, columnClasses.ts, WeekGrid.module.css
│  ├ DayHeaderRow.tsx, TimeRow.tsx, WorkedRow.tsx, ToAssignRow.tsx
│  ├ ProjectRow.tsx, HoursCell.tsx, CellNotePopover.tsx, AddProjectRow.tsx
├ panel/
│  ├ DayPanel.tsx            Drawer, header, Clear day
│  ├ DayTimesSection.tsx, IntervalLine.tsx
│  ├ DayAbsenceSection.tsx, DayResultSection.tsx, DayNoteSection.tsx
└ logic/                     pure functions with tests
   ├ weekWindow.ts           which weeks are loaded, growing, jumping
   ├ weekRows.ts             which project rows a week shows (allocated / added / suggested)
   ├ weekSummary.ts          week totals, row hours, booking state, week-end balances
   ├ visibleDays.ts          which day columns are visible
   ├ gridNav.ts              keyboard target cell across weeks; focus day for a new row
   ├ intervals.ts            new-interval defaults, interval problems, copy source
   ├ dayTexts.ts             absence labels, problem texts, worked explanation
   └ weekLabel.ts            "Week 46", "9 - 15 Nov 2026", accessible day names
```

**Where state lives**

- Data (times, allocations, notes) only in the app store; every edit is a store action
  (one undo step). The timesheet keeps no copies.
- Session-only UI state in `state/timesheetUi.ts`: rows added per week, dismissed
  suggestions per week, the day open in the panel, the highlighted day.
- Cell positions for keyboard movement in a module-level registry (`gridFocus.ts`); cells
  are found in the DOM by `data-cell="<date>|<projectId>"`.

**Performance**

- Each card subscribes only to its own 7 entries plus the 21 days before (for
  suggestions) with a shallow compare, so an edit re-renders at most the 4 cards that
  include that day. Cards, project rows and cells are memoised; a cell's props are
  primitives.
- Off-screen cards use `content-visibility: auto` with an estimated height; the browser's
  scroll anchoring is off for the list and replaced by `scrollAnchor.ts` (keeps the top
  week in place when cards get their real height or weeks are added above).
- The flextime balance is computed once for all loaded weeks (`flextimeSeries`).

**Column widths:** set on the list in `TimesheetView.module.css` from the list width
(container query units) and the number of day columns, never from a card's content, so
the days line up. When the Weekends switch is off but a loaded weekend holds data, room
for two narrow weekend columns is reserved (`--ts-reserve`).

## How to change common things

- **Add a row type to the card:** a new `<Name>Row.tsx` in `week/` using `GridRow` and
  the column classes; render it in `WeekCard.tsx`.
- **Change which projects are suggested:** `logic/weekRows.ts` (`weekRows`,
  `shouldSuggest`, `MAX_SUGGESTIONS`) and the lookback in `week/useWeekModel.ts`.
- **Change keyboard behaviour of cells:** `week/HoursCell.tsx` (keys) and
  `logic/gridNav.ts` (where a move goes).
- **Change how many weeks load:** `logic/weekWindow.ts` (`WEEKS_BEFORE`, `WEEKS_AFTER`,
  `LOAD_STEP`).
- **Change the day panel's result breakdown:** `panel/DayResultSection.tsx`.
- **Column widths:** `TimesheetView.module.css` (`--ts-label-min`, `--ts-total-w`, the
  clamp limits of `--ts-day-w`).
