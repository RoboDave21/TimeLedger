# Timesheet - decision log

Why the timesheet is built the way it is. Newest entries at the bottom.

## 2026-11-13 - Week cards subscribe to their own days only

Each card reads its 7 entries plus the 21 days before (for "recently used"
suggestions) with `useShallow`, instead of `data.days`. Entries keep their identity
when untouched, so an edit re-renders at most the 4 cards whose range contains the
day. The view itself does subscribe to the data (for the flextime balances), but only
passes primitives (`monday`, `flexEndHc`) to the memoised cards.

## 2026-11-13 - Manual scroll anchoring instead of the browser's

Off-screen cards use `content-visibility: auto`, so their height is an estimate until
they come near the view. Chromium's own scroll anchoring did not compensate when such
a card above the view got its real height (the current week drifted by ~30 px after
opening), and it does nothing at scroll position 0 when weeks are added above. The
list sets `overflow-anchor: none` and `state/scrollAnchor.ts` remembers the top
visible week and its offset, restoring it after any card resize (ResizeObserver) and
after weeks are added.

## 2026-11-13 - Jumps are instant, not smooth

"Today", previous/next week and the date field scroll instantly. A smooth scroll was
cut short whenever a card scrolling into view got its real height and the anchor
corrected the position, so the target week was sometimes not reached.

## 2026-11-13 - Column widths from the list width, not from content

All cards use the same column widths so the days line up down the page: day columns
share the list width (container query units, 68-136 px), the label column takes what
is left (212-420 px), the total column absorbs the rest. A card that shows a weekend
day only because it holds data (Weekends switch off) gets narrow weekend columns, and
the list then reserves room for them in every card.

## 2026-11-13 - One shared right-click menu and a module-level focus registry

A `Menu` per cell would mount hundreds of popover hooks; `TimesheetMenuProvider` owns
one menu and returns the focus to the cell when it closes. The layout of each card's
cells (rows x days) is kept in a module-level registry (`state/gridFocus.ts`) rather
than React state: it changes rarely and nothing needs to re-render when it does.

## 2026-11-13 - R / Space fill the rest; ignored while typing

Hour fields never contain letters or spaces, so R and Space are free as "fill the
rest" keys. While the user has typed a number that is not committed yet, they do
nothing (filling would mix the typed and the computed value).

## 2026-11-13 - HoursInput follows outside value changes while focused

Undo or "fill the rest" change a cell's value while it has the focus. The shared
`useCommitInput` kept showing the old draft, and leaving the field then committed the
old value again (undoing the undo). It now replaces an untouched draft with the new
value and re-selects it (`src/renderer/ui/Input/useCommitInput.ts`). Behaviour while
the user is typing is unchanged.

## 2026-11-13 - Suggested rows

Pinned projects first, then projects used in the 3 weeks before the card (most recent
first), at most 8, only for the current week, future weeks and weeks that still have
hours to assign - completed past weeks stay compact. Hiding a suggestion is session UI
state per week, like rows added with "Add project"; neither is stored.

## 2026-11-13 - Clearing a row keeps it

"Clear row" adds the project to the week's added rows before clearing, so the empty
row stays and can be filled again; "Remove row" removes an empty added row.

## 2026-11-13 - First draft replaced by a month view ("sketch B")

The owner tested the first draft (endless list of week cards) with real data. Feedback:
1. Too many numbers with equal weight (flextime three times, the target next to every
   day, clock times in the most prominent row) - it was not obvious which number means
   what.
2. No endless scrolling: pick a month and a year; even a whole year must not mean a lot
   of scrolling.
3. Hours not on a project are **not** a problem to drive to zero: only about 90 % of the
   time is booked to projects, the rest stays on the own cost center. "To assign" in
   amber was wrong; the interesting figure is the share on projects.
4. Many weeks at a glance; finished weeks take one line.
5. The best shortcuts must be visible, not hidden.

The approved sketch: a year strip with twelve months, the month's weeks collapsed to
one line (split bar, worked hours, share, booking mark) or expanded to the grid, and a
month panel "October by project". Removed: the Time row, the per-day target, the To
assign row and top-bar chip, the per-week flextime figures, suggested empty rows, the
week window / infinite loading and the date jump field.

Non-obvious decisions:
- **Weeks belong to the month of their Thursday** (ISO rule, as in booking labels), so
  every week appears exactly once. The month panel nevertheless covers the *calendar*
  month, because that is what is booked in SAP; the subtitle says so.
- **The selected month starts at the month of today's week** (not the calendar month
  of today), so today's week is always visible when the screen opens; the "current"
  mark in the year strip uses the same rule.
- **The selected month is local state** of the view (the brief: opening the screen
  selects the current month); expanded weeks per month are session state in the UI
  store, created the first time a month is shown.
- **Row order is frozen while a week is open** (`stableOrder`): rows are sorted by hours
  when the week opens, new rows are appended. Re-sorting on every edit would move the
  row away from under the cursor while typing.
- **Week total distribution** uses quarter-hour steps with largest remainders; a total
  that is not a multiple of 0.25 h leaves one odd piece on one day so the sum is exact.
  The project's own old hours do not count as taken (they are replaced).
- **The week total field is re-created after each commit.** The resulting total can
  differ from what was typed (not enough free hours); the shared input would otherwise
  keep the typed text as an unsaved draft, which re-applied it on leaving the field and
  sent Ctrl+Z to the text field instead of the app.
- **"Like last week" uses last week's worked hours as the base** (falls back to the sum
  on projects when last week has none), replaces this week's allocations (notes of
  those rows go too) and places the biggest project first.
- **Project colours by rank of hours in the selected calendar month**, 8 distinct plus
  "other". Consequence: colours can change when the ranking changes after an edit; a
  stable per-project colour would need a stored colour per project (not done).
- **Clicking an empty past working day adds the first interval right away** (07:30,
  open end) and focuses its start, instead of the two clicks of the first draft. The
  open interval shows the warning marker until the end is typed.
- **Warnings only for real problems:** "no times on a past working day" is no longer a
  problem marker (it is a quiet dash); hours not on a project are never amber.
- **With the day panel open on a wide window, the month panel moves below the weeks**,
  otherwise the week grid would be squeezed below its minimum width.

## 2026-11-13 - Owner feedback round: overtime, no goal, Add project

After testing with his real data the owner asked for six changes:

1. **Overtime at every level.** He wants to see per day, per week and for the month
   how far he is above or below his target. "Overtime" = credited hours + absence
   credit - target (`flexDeltaHc`). Shown quietly (muted digits, only the sign
   tinted), never as a warning. The word "Overtime" is used throughout the screen; the
   top-bar chip keeps the flextime *balance*. Because a collapsed week line now holds
   several numbers, one quiet column header labels them once (Worked, Overtime, On
   projects, SAP) and the lines use fixed-width columns (CSS subgrid) so they align.
   Non-obvious: only days with time data count, **also for the target** shown next to
   the overtime (month panel, week tooltip). Otherwise today before clocking (or a
   forgotten day) would add to the target but not to the overtime, and "Worked 75.8,
   Target 77, Overtime +3.3" would not add up. The month block shows "Absences" when
   there are any, for the same reason.
2. **The 90 % goal is gone** (marker, "Goal about 90%", setting `projectShareGoalPct`).
   The owner reads the share himself and does not want a target. A stray key in an
   already saved settings file is harmless, so no migration.
3. **One Expand all / Collapse all toggle** instead of two buttons: "Expand all" while
   at least one week is collapsed.
4. **The break deduction is said in words** (`logic/ruleNotes.ts`) in the day panel,
   the day tooltip and the tooltip of a small cup icon on days where time was deducted
   - the automatic deduction costs him credited time and he wants to notice it (info
   tone then, quiet otherwise). Frame-time cuts get the same treatment ("13 min after
   19:00 not credited"). When the only gaps lie outside the break window, the text
   names the window ("No break between 11:00 and 14:00 - ...") instead of the
   misleading "No break clocked".
5. **Suggestion chips removed in favour of search.** One quiet "Add project" button
   opens the picker: "Recent" = the five projects used most recently up to the end of
   the week (active, not rows yet), then everything by category; no "Pinned" group
   (`ProjectPicker` got an additive `hidePinned` option). "Recent" looks back a year and
   is computed only while the picker is open, so the week's store subscription shrank
   from 21 to 7 days before the week.
6. Docs updated (feature doc, DESIGN, CODEMAP).

## 2026-11-13 - Calendar-month weeks, week-level hours, no distributing week total

Owner decisions of change round 2 (logic part; the UI is redesigned next): the month
view is strictly the calendar month - a week spanning two months appears in both,
each time with only that month's days (`weekSegmentsOfMonth`), replacing the Thursday
rule. Hours can be assigned to a project for a whole week segment without a day
(`weekAllocations`); they are never spread over the days, so the editable week total
that distributed (`distributeTotal`, `planWeekTotal`) was removed. The week column
now edits the week-level hours; "Like last week" writes week-level hours (shares of
the previous ISO week as a whole) and keeps day hours. "Fill the rest" of a day adds
min(day rest, segment rest), so it never pushes a segment over its worked hours.
Interim UI: days of the neighbouring month are empty placeholder cells.

## 2026-11-13 - Change round 2, visible part: Whole week column, colours, six labels

The owner tested the month view with his real data. What matters to him: every number
obviously labelled, a logical and calm layout, assigning more hours than worked must
never happen and has to stand out strongly, while unassigned hours are normal (they
stay on his cost center).

1. **"Whole week" and "Total" columns.** Week-level hours (from the logic part) get
   their own column that looks and behaves like a day cell (same input, "Rest 4.3"
   placeholder with the `R` hint, R / Space / double-click = `fillWeekRemaining`, part
   of the keyboard grid as the column after Sunday). A read-only muted "Total" (day +
   week-level hours) sits next to it. The two columns are set apart only by a tint and
   a hairline - the old boxed "week total input" looked like a different kind of thing
   and invited the misreading that it distributes.
2. **The week's figures moved into the header rows** above Whole week + Total, on the
   same lines as the day values, and the big worked-hours number at the far left went
   away: one place per figure, labelled once by the row labels "Worked", "Overtime",
   "On projects". The owner had noticed that those labels sat vertically off; the
   header is now one grid row whose five line tracks every cell shares (CSS subgrid)
   with baseline alignment, measured equal in the browser. Collapsed lines and the
   month panel align by baseline too.
3. **Overtime coloured, over-assignment filled.** Overtime is a normal delta: green
   text for plus, red text for minus, normal weight, zero neutral. Over-assignment is a
   different, much stronger signal: a filled danger badge with an alert icon ("0.5
   over", tooltip "More hours assigned than worked") in the day's rest cell, the Total
   rest cell, the week header / collapsed line, the month panel and the day panel.
   No other element on the screen uses that filled style, so it cannot be confused with
   a negative overtime. The existing `Badge solid tone="danger"` and its tokens already
   gave light text on the solid fill; no new tokens were needed.
4. **Exactly six labels** with the owner's English names: Office, Home office,
   Vacation, Flextime off (his "Zeitausgleich"), Doctor's visit, Sick. "Paid leave" is
   no longer offered (old `otherPaid` data shows "Other absence" and can be cleared).
   Names and tones live in one module (`logic/dayKinds.ts`) so no component spells
   them out. Tones: Vacation = info, Flextime off = flextime, the rest neutral - home
   office, sick and doctor's visits carry no extra meaning that would justify a
   colour, and the accent is reserved for selection. The day context menu can switch
   all work intervals of a day between Office and Home office.
5. **Split weeks** are labelled with their real range and get a quiet link to the
   other part ("28 - 30 Sep in September"); it reuses the existing "show this day"
   navigation (`goTo('timesheet', { date })`), which selects the month, opens the
   week and highlights the day.
6. **Month panel order** Target, Worked, Absence, Overtime (the owner's definition),
   with the deduction explained in the Target tooltip and the absence breakdown per
   kind in the Absence tooltip.
