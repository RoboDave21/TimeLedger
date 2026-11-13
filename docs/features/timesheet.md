# Timesheet

The main screen: distribute each day's worked hours onto projects, one month at a
time. Code: `src/renderer/features/timesheet/`. Decisions: `docs/history/timesheet.md`.

## What the user sees

The screen always shows **exactly one month** - nothing scrolls endlessly.

- **Year strip** (stays at the top while scrolling): previous / next year, **Today**,
  and the twelve months. The selected month is highlighted; the month that owns
  today's week has a thin line under its name. A month carries at most one quiet mark:
  a **check** when everything on projects in that calendar month is booked in SAP, a
  small **dot** when it has worked hours not booked yet, nothing without data. The
  tooltip says the month's worked hours, share on projects and booked hours.
- Opening the screen selects the month of today's week. Another screen can ask for a
  day (`goTo('timesheet', { date })`): its month is selected, its week opened and the
  day briefly highlighted.
- **Top bar:** the **Weekends** switch (`settings.ui.showWeekends`).
- **No projects yet:** a banner links to the Projects and Import screens.

### "Overtime" on this screen

**Overtime** = credited hours + absence credit - target, i.e. the day's flextime delta
(`flexDeltaHc`, see `docs/features/time-rules.md`). It is shown at every level - day,
week and month - signed and without needless zeros ("-0.13", "+1.95"), in a quiet
secondary style: muted digits, only the sign carries a subtle tone (green plus, red
minus). It is never a warning. Days without time data (future days, today before
clocking, a forgotten day), holidays and full-day absences that come out at zero show
nothing. Only days with time data count - also for the target shown next to it - so
worked + absences - target = overtime always adds up. The screen says "Overtime"
everywhere; the top-bar chip keeps showing the flextime *balance*.

### Which weeks belong to a month

A week belongs to the month that contains its **Thursday** (the ISO rule, also used for
booking labels). So every week appears in exactly one month, and a month has 4 or 5
weeks. Example: 1 Oct 2026 is a Thursday, so October 2026 = weeks 40 to 44 (28 Sep to
1 Nov). Days of such a week in a neighbouring month are fully editable; their header
is muted and shows the month ("30 Sep"), the tooltip says "Counts toward September".

### Month header and weeks

"October 2026  Weeks 40 - 44", with one toggle on the right: **Expand all** while at
least one week is collapsed, otherwise **Collapse all**. Below, the weeks in one card.
Its first line is a quiet **column header** that labels the figure columns once:
**Worked**, **Overtime**, **On projects**, **SAP**. Collapsed lines and expanded
headers use the same fixed-width columns, so the figures line up from week to week.

- **Collapsed week = one line:** "Week 40", the working-day range ("28 Sep - 2 Oct";
  through the weekend only if it has data), a **split bar** of the week's worked hours
  by project (rest in the neutral track colour), then the columns: **worked hours**
  ("39.2 h"), **overtime** ("+0.7"; tooltip: worked, absences, target), **share on
  projects** ("91%" = hours on projects / worked hours) and the booking mark (check =
  booked, dashed circle = partly booked, amber = changed after booking). A week without
  worked hours shows a dash, a week that is entirely vacation / holiday says so. Click
  (or Enter / Space) expands it; several weeks can be open.
- **Which weeks start expanded** when a month is first opened in a session: the week
  containing today if it is in this month, otherwise the earliest week with worked
  hours that is not fully booked. Expanded weeks are remembered for the session.
- **Expanded week**
  - Header: "Week 43", range (click collapses), **Like last week** and a menu (*Clear
    all allocations of this week* - asks first; *Book this week* - opens Booking with
    the Monday), then the same columns as a collapsed line: worked, overtime, share on
    projects and the booking state ("not booked" in grey when hours are on projects but
    nothing is booked).
  - Day header row: weekday and date, the **hours of the day** as the one prominent
    number, the day's **overtime** in small quiet text under it ("-0.13") and a mini
    split bar; holiday or absence name instead when there are no hours. The label cell
    names the two numbers once ("Worked", "Overtime"). Today is tinted. A warning
    triangle only for broken clock times (open interval, overlap, end before start). A
    small quiet **cup icon** marks days where the break rule deducted time; its tooltip
    says how much ("No break clocked - 30 min deducted automatically"). Hover on the
    day: clock times, what the rules did (frame time, break - the same sentences as in
    the day panel), worked vs target and the overtime. Click opens the day panel; a
    past or current working day without times shows a dash, and clicking it opens the
    day panel with a first interval line already added and its start focused.
    Right-click: Vacation, Sick leave, Flextime day, Other paid leave, Clear absence,
    Open details.
  - Project rows: one per project with hours this week, most hours first (the order
    stays put while the week is open, so rows do not jump while typing), then projects
    added with **Add project**. Label: colour dot, name, SAP code (muted, cut off when narrow;
    full text in the tooltip); row menu: *Fill the rest of every day*, *Clear row*.
  - **Week total** (last column, drawn as an input): type a total to spread it over the
    days (rules below); clear it to clear the row.
  - **Rest row** "Rest, stays on cost center": hours of each day not on a project, in
    muted neutral text - this is normal (about 10 % stays on the own cost center). Only
    more on projects than worked is an error: "0.5 over" in red.
  - **Add project** below the rows: one quiet button that opens the project search.
    The list starts with **Recent** - the five projects used most recently up to the
    end of this week (most recent first, active only, not rows of the week yet) - then
    all other projects grouped by category (category order, names A-Z). No "Pinned"
    group here. Typing filters across everything; "Create project" stays. The new row
    is focused on today, else on the first day with free hours.

### Month panel "October by project" (right; below the weeks in narrow windows)

What the **calendar month** adds up to ("1 - 31 Oct, as booked in SAP"), independent of
which weeks are shown. On top a small block **Worked**, **Absences** (only when there
are any), **Target** and **Overtime** - days with time data only, see "Overtime" above.
Then what will be booked in SAP: projects by hours with a bar, **On projects**, **Rest,
cost center**, **Share on projects** with a plain neutral bar (no goal - the owner reads
the share himself), "121 h of 162.7 h booked" and **Book October** (opens Booking with
the 1st of the month). The panel can be collapsed (remembered in `localStorage`). While
the day panel is open on a wide window, the month panel moves below the weeks.

### Project colours

Split bars, row dots and the month panel use the same colour for the same project:
projects are ranked by hours in the selected calendar month (projects only in the shown
weeks' neighbouring days come after them); the top 8 get distinct colours, the others
share a neutral "other" colour. See `docs/DESIGN.md` ("Project colours").

### Keyboard

| Keys | Action |
| ---- | ------ |
| PageUp / PageDown | previous / next month (not while a text field has the focus) |
| type a number, Enter | commit and move one row down (Shift+Enter: up) |
| Tab / Shift+Tab | commit and move right / left (wraps to the next row, then into the next expanded week) |
| Arrow Up / Down | move between rows (into the neighbouring expanded week, same weekday) |
| Arrow Left / Right | move between days when the text is fully selected or the caret is at the edge |
| **R** or Space, double-click | add the day's rest to this cell - an empty focused cell shows "Rest 0.8" and an `R` key cap |
| Delete / Backspace | clear the cell when the value is fully selected |
| Escape | revert what was typed |
| right-click a cell | Fill the rest (R), Clear, Note... |
| week total: Enter / Arrow Up / Down | commit and move to the next / previous total |
| Ctrl+Z / Ctrl+Y | undo / redo (every change, also a whole week total or "Like last week", is one step) |

- Values are free decimals ("8", "8,5", "8.25", "7:30"); 0 or empty removes the allocation.
- Hours are shown without needless zeros ("6", "5.2", "8.37"); percentages are whole.
- Cells with a note have a small corner mark (tooltip shows the note). Cells booked in
  SAP have a small green dot ("Booked 4 h"); amber when the value changed since.

### Distribution rules (week total and "Like last week")

**Week total** typed for a project:
1. Only days with worked hours take part.
2. Each day can take at most its **free hours** = worked minus what the other projects
   have on that day (the project's own old hours are replaced).
3. The total is spread **proportionally to the free hours**, in steps of **0.25 h**. The
   leftover steps go to the days with the largest remainders, so the days add up
   exactly to the total (a last odd piece like 0.1 h goes to one day).
4. If the total is more than the free hours of the week, every day gets its free hours
   and a message says "Only 31.2 h were free in week 43".

**Like last week:** each project's share of last week's worked hours (e.g. 23 of 39.5 h)
is applied to this week's worked hours; the project's total is rounded to 0.25 h and
spread with the rule above, biggest project first. Archived projects are skipped (their
share stays as rest). If the week already has hours on projects, it asks before
replacing them. Disabled (with an explaining tooltip) when last week has no hours on
active projects or this week has no worked hours.

### Day panel (right side, non-modal)

Stays open while other days are clicked; previous / next day buttons (weekends are
skipped while hidden). Sections: **Times** (one line per interval: start, end, kind,
note, remove; *Add interval*; Enter in the last end field adds the next line; *Copy
times from previous working day*), **Absence** (None / Vacation / Sick / Flextime day /
Paid leave, optional hours for part of the day), **Result** (clocked, outside frame
time, break deducted, credited, then what the rules did in plain words, the override
field, worked, covered by absence, target, overtime, assigned to projects, rest /
over-allocated), **Note**, and **Clear day** (asks first; project hours are kept).

The plain-words notes (`logic/ruleNotes.ts`) use the info tone when the rule cost
credited time (worth noticing) and a quiet tone otherwise:

| Situation | Text |
| --------- | ---- |
| no break clocked, time deducted | "No break clocked - 30 min deducted automatically" |
| gaps only outside the break window | "No break between 11:00 and 14:00 - 30 min deducted automatically" |
| break too short | "Break of 22 min was too short - 8 min deducted (minimum 30 min)" |
| only partly deducted (day just over 6 h) | "... 10 min deducted automatically (only the time over 6 h)" |
| break long enough | "Break of 35 min - nothing deducted" (quiet) |
| no break rule that weekday | "No break rule on Fridays" (quiet) |
| day too short for the rule | "Under 6 h - no break deducted" (quiet) |
| work outside the frame time | "15 min before 06:45 not credited", "13 min after 19:00 not credited" |

## How it is built

```
TimesheetView.tsx            selected month (local state), year strip, banner, weeks, panels
├ TimesheetTopBar.tsx        Weekends switch in the top-bar slot
├ month/
│  ├ YearStrip.tsx, useYearMarks.ts   year arrows, Today, 12 months with marks + tooltips
│  ├ MonthHeader.tsx         "October 2026  Weeks 40 - 44", Expand all / Collapse all toggle
│  ├ useMonthModel.ts        weeks of the month, calendar-month summary + time, colours, week states
│  ├ MonthPanel.tsx, MonthProjectList.tsx   "October by project"
│  └ MonthTimeBlock.tsx      Worked / Absences / Target / Overtime at the top of the panel
├ week/
│  ├ WeekSection.tsx         memoised; collapsed WeekLine or WeekHeader + WeekGrid
│  ├ useWeekModel.ts         narrow store subscription (own 7 days + the week before)
│  ├ WeekColumnHead.tsx      "Worked  Overtime  On projects  SAP" above the weeks
│  ├ WeekLine.tsx, WeekHeader.tsx, WeekFigures.tsx (shared figure columns), WeekLine.module.css
│  ├ OvertimeValue.tsx       signed, quiet overtime (also used by the month panel)
│  ├ BookingMark.tsx, LikeLastWeekButton.tsx, WeekMenu.tsx
│  ├ WeekGrid.tsx            rows, stable row order, keyboard layout registration
│  ├ GridRow.tsx, columnClasses.ts, WeekGrid.module.css
│  ├ DayHeaderRow.tsx, DayHeadCell.tsx (one day: hours, overtime, break icon, menu)
│  ├ ProjectRow.tsx, HoursCell.tsx, WeekTotalCell.tsx, CellNotePopover.tsx, RestRow.tsx
│  └ AddProjectButton.tsx    "Add project": picker with Recent (5), then all projects
├ panel/                     day panel (DayPanel, times, absence, result, note)
├ state/
│  ├ timesheetUi.ts          Zustand UI store: expanded weeks per month, added rows, panel day, flash
│  ├ weekEdits.ts            week total, clear row, "Like last week" (one undo step each)
│  ├ useMonthKeys.ts         PageUp / PageDown
│  ├ gridFocus.ts            registry of week layouts + focus movement between cells
│  └ TimesheetMenuProvider.tsx  one shared right-click menu
└ logic/                     pure functions with tests
   ├ expandedWeeks.ts        which weeks start expanded
   ├ weekRows.ts             row ids, stable order, "Recent" ids of the Add project picker
   ├ weekSummary.ts          week figures (split, share, overtime, booking state, "Vacation" label)
   ├ monthTime.ts            month panel: worked, absences, target, overtime
   ├ ruleNotes.ts            break and frame-time sentences ("No break clocked - ...")
   ├ weekTotal.ts            week total -> hours per day (free hours, distribution)
   ├ visibleDays.ts          which day columns are visible
   ├ gridNav.ts              keyboard target cell across weeks; focus day for a new row
   ├ intervals.ts            new-interval defaults, interval problems, copy source
   ├ dayTexts.ts             absence labels, problem texts, day tooltip lines, day overtime
   └ weekLabel.ts            "Week 46", "28 Sep - 2 Oct", "October 2026", "Weeks 40 - 44"
```

Shared logic used here (`@shared`): `weeksOfMonth`, `monthOfWeek`, `shiftMonth`,
`monthKey` (`calendar/monthWeeks.ts`); `summarizeAllocations`, `sharePct`, `monthMark`
(`stats/allocationSummary.ts`); `distributeTotal` (`stats/distribute.ts`);
`planLikeLastWeek` (`stats/likeLastWeek.ts`); `recentProjectIds` (`stats/projectUsage.ts`,
for the picker's "Recent", computed only while the picker is open); `assignProjectColors`
(`stats/projectColors.ts`, mapped to tokens by `projectColorMap` in `@renderer/common`).

**Where state lives**

- Data (times, allocations, notes) only in the app store; every edit is a store action,
  week-wide edits use `batch` (one undo step). The timesheet keeps no copies.
- The selected month is local state of `TimesheetView` (reset when the screen opens).
- Session-only UI state in `state/timesheetUi.ts`: expanded weeks per month ("2026-10"),
  rows added per week, the day open in the panel, the highlighted day.
- The month panel's collapsed state: `localStorage` key
  `timeledger.timesheet.monthPanelCollapsed`.
- Cell positions for keyboard movement in a module-level registry (`gridFocus.ts`);
  cells are found in the DOM by `data-cell="<date>|<projectId>"`, week totals by
  `data-total="<monday>|<projectId>"`.

**Performance**

- Each week subscribes only to its own 7 entries plus the 7 days before with a shallow
  compare, so an edit re-renders at most the weeks that include that day. Weeks,
  project rows and cells are memoised; a cell's props are primitives.
- The colour map keeps its identity while the ranking does not change.
- The month model and the year marks compute the month / year once per edit (cheap).

**Column widths:** set on the weeks card in `TimesheetView.module.css` from its width
(container query units) and the number of day columns, so the days of all expanded
weeks line up. When the Weekends switch is off but a weekend of the month holds data,
room for two narrow weekend columns is reserved (`--ts-reserve`).

## How to change common things

- **Change which weeks start open:** `logic/expandedWeeks.ts`.
- **Change the spreading of a week total:** `@shared/stats/distribute.ts` (step size,
  remainders) and `logic/weekTotal.ts` (which days take part).
- **Change "Like last week":** `@shared/stats/likeLastWeek.ts` and `state/weekEdits.ts`.
- **Change the "Recent" group of Add project:** `logic/weekRows.ts` (`MAX_RECENT`) and
  `RECENT_LOOKBACK_DAYS` in `week/AddProjectButton.tsx`.
- **Change the break / frame-time sentences:** `logic/ruleNotes.ts` (+ test).
- **Change what "Overtime" shows:** `logic/dayTexts.ts` (`dayOvertimeHc`),
  `logic/weekSummary.ts` (`weekOvertimeHc`), `logic/monthTime.ts`; the look is
  `week/OvertimeValue.tsx`.
- **Change keyboard behaviour of cells:** `week/HoursCell.tsx` (keys) and
  `logic/gridNav.ts` (where a move goes).
- **Change the month panel:** `month/MonthPanel.tsx`, `month/MonthTimeBlock.tsx`.
- **Column widths:** `TimesheetView.module.css` (`--ts-label-min`, `--ts-total-w`, the
  clamp limits of `--ts-day-w`); the figure columns of the week lines:
  `grid-template-columns` of `.line` in `week/WeekLine.module.css`.
