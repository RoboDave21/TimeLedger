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

## 2026-11-14 - Test-report fix round: columns that always fit, the day panel beside the weeks

From the full-app test report (Timesheet findings 1-5, 14, 15, 17-20, 41, 43 and two
questions).

1. **Columns shrink in a fixed order instead of being cut.** With weekends on, the
   Whole week and Total columns disappeared at 1280 and 1024 because days never went
   below 68 px. Now: days shrink to 68 px first, then the label column gives up room
   (196 -> 144 px), then the days go down to 52 px - still enough for "12.34" once the
   cell paddings were trimmed to 2 px. All nine columns fit at 1024 x 640. Total is a
   fixed 76 px everywhere and the label column takes whatever is left (at 1920 the
   label column is about 530 px, the days 128 px), because a wide Total looked broken
   (finding 14) while long project names and SAP codes profit from the room.
2. **The over badge wraps instead of a wider Total.** "123,45 zu viel" needs about
   110 px; widening Total for a rare alarm would cost every week a column's worth of
   room. The badge now wraps between the number and the words (each part stays whole,
   so it never reads "9,73 zu vi"), icon dropped when narrow.
3. **"Rest" hint as an overlay, parts drop out instead of overlapping.** The hint was a
   right-aligned placeholder with an absolutely placed key cap, which overlapped as
   soon as the number had two digits. It is now one line laid out right to left that
   wraps onto a hidden second line: first the R key cap, then the word "Rest" drop out;
   the amount always stays. Works for any width and number without measuring.
4. **Day panel below the top bar; the screen moves aside rather than being covered.**
   The panel starts under the top bar (Flextime and Vacation chips stay visible) and
   the whole timesheet - year strip, weeks, month panel - gets a right margin of the
   panel's width, so nothing sits behind it. The panel is 380 px up to about 1300 px
   (420 px above), which is what lets all columns stay visible at 1280 with weekends
   off. Where the weeks still do not fit (1024, or weekends on at 1280), the weeks card
   scrolls sideways inside itself, with sticky row labels, and the day open in the
   panel is scrolled into view. The owner allowed covering the right part of the grid
   there; scrolling was chosen instead because covering would hide Thursday/Friday at
   1024 - exactly the day being edited - and keeps Whole week and Total reachable.
   The months of the year strip take their own row (two rows of six at 1024) instead
   of overlapping in the narrower strip.
5. **Month panel footer is honest about changes.** When a week of the month was changed
   after booking, the footer shows the same amber "Changed after booking - book again"
   as the week lines, and "X h of Y h booked" is hidden whenever more is booked than is
   now on projects (that sentence read as if hours had appeared from nowhere). "Book
   December" is disabled with a tooltip when the month has neither project hours nor
   bookings (with bookings but no hours it stays enabled - the user may need to take a
   booking back). The subtitle no longer says "as booked in SAP" but "the period you
   book in SAP".
6. **Month header names the weeks actually listed** ("KW 45 - 49" when the weekend-only
   week 44 is hidden), computed from the shown segments.
7. **Day panel numbers in one format.** The Result block is compared down the column, so
   every hour figure has two decimals and "h" (overtime "+0.33 h" too, via a new
   `trimZeros` switch on `OvertimeValue`); clocked time and minute deductions stay
   durations ("8:22"). Broken clock times use the warning tokens (text and an amber end
   field) instead of the red input-error look.
8. **R with nothing to fill** already showed a toast, but it said "nothing left on this
   day" when the day did have a rest and only the week was full. The day cell now
   knows that case and says "this week is already fully assigned".
9. **Undo names match the menu**: "Fill the rest of every day" (was "Fill the rest of the
   week") and "Fill the rest as week hours" (was the generic "Edit week hours").
10. **Links to week-level hours highlight the Whole week column.** SAP Booking's
    "Whole week, Week 46" source passes `wholeWeek: true` (new optional `NavParams`
    field); the timesheet then flashes the Whole week column of that week instead of
    its Monday. The whole column, not one cell, to match how day links flash a day
    column (one line changed in `features/booking/table/BookingRow.tsx`).

## 2026-11-14 - Absence for several days ("Several days...")

The action `setAbsenceRange` existed but had no UI. It is offered in the Absence section
of the day panel, only for a whole-day Vacation, Sick or Flextime off, behind a quiet
"Several days..." button so the usual one-day case looks exactly as before. Choices:

- The range starts at the open day (which already carries the absence the user just
  chose); the "Until" date is preset to the Friday of that week when still ahead - the
  common vacation week is then two clicks.
- Weekends and public holidays are skipped (the action's rule: days with a target);
  clock times and project hours stay; an absence those days already had is replaced
  (same as choosing it on each day).
- At most 42 calendar days (six weeks) per step, so a typo in the year cannot fill
  months; a date before the open day is refused. The field says why, the button stays
  disabled.
- One undo step "Set absence for several days" (new undo key `setAbsenceRange`); the
  action now returns the number of working days in the range for the toast ("Vacation:
  5 days set (weekends and holidays skipped)", with Undo). The open day's own absence
  stays a separate, earlier undo step.

## 2026-11-14 - Stable project colours

Colours used to follow the project's rank of hours in the selected month, so they
changed while typing (a project went from teal to orange after 8 h were entered) and
from month to month. The owner wants each project to keep its colour. The new rule
(`assignProjectColors` in `src/shared/stats/projectColors.ts`, hook `useProjectColors`
in `@renderer/common`):

- Projects are coloured one after another in **creation order** (`createdAt`, ties by
  stored order). Each takes the **first palette colour that no earlier project uses in
  a calendar month they share** (months with day or week-level hours). So the projects
  of one month get different colours as far as the 8 colours allow.
- **Hours do not matter**, only which months a project has hours in. Typing hours for
  a project that already has hours in that month never changes any colour; the same
  project has the same colour in every month and on every screen.
- **No stored data, no migration.** Deleting an unused project or adding a new one
  changes nothing for the others.
- Projects without any hours (a row just added) show the neutral "other" colour until
  they get hours. Before, every project beyond the 8 biggest of the month was "other";
  now every project with hours has a real colour.

Considered and rejected: a hash of the id (stable, but two of five projects of a month
share a colour most of the time); creation order modulo 8 (stable, but projects of a
month collide just as randomly, and deleting a project shifts every later one); storing
a colour per project (needs a migration and a picker, which the owner does not want
now).

Known limits:
- **More than 8 projects in a month:** colours repeat. A project then takes the colour
  it shares the fewest months with, which need not be a small project - the biggest
  projects of a month are not guaranteed distinct (that would need hours, i.e. colours
  that move while typing). Names and hours are always shown as text.
- **First meeting of two projects:** when a project gets its first hours in a month
  together with an older project of the same colour that it never shared a month with,
  the newer of the two changes colour once (everywhere). This happens when an old
  project is used again; normal work on the same projects never triggers it.
- Insights colours its bars by **category**, not by project, so it is not affected.

## 2026-11-14 - Week list redesign: one card per week, labelled figures, fields

The owner looked at the week list and asked for a calmer, self-explaining look. His
points and what was done:

- **The column header above the weeks is gone** (`WeekColumnHead`). It sat close to
  the edge and, once weeks were expanded, nobody knew what it referred to. Each figure
  of a week line now carries its own small muted label ("Ist 40,45 h", "Überstunden
  +1,95", "70 % auf Projekten"), so the numbers stand for themselves. The figure
  columns keep fixed widths per language (`--ts-fig-*` on the week list) so numbers
  still line up from week to week. Below 630 px of list width (day panel open on a
  small window) "Worked" and "Overtime" drop their labels first - the unit "h" and
  the sign still say what they are; "on projects" stays. A week without times shows
  one quiet "no times yet" instead of dashes.
- **No per-week SAP status any more** ("booked", "not booked", the SAP column): the
  owner books by hand and checks himself. Only the amber "changed after booking"
  stays, because it asks for action (`ChangedMark`; with its short text in the
  expanded header). The month panel and the year strip keep the month's state.
- **Each week is its own card** with a gap between cards - the weeks no longer stick
  together in one block. The cards stay inside one sideways-scrolling list, so the
  columns of all weeks still line up and scroll together; the grid subtracts the
  card's two border pixels (`--ts-card-chrome`). The current week has an accent
  border and the words "this week" (dropped first on narrow lists); the old inset
  accent line, repeated by the sticky labels, is gone.
- **Figure row labels right-aligned**, next to the numbers they describe; project
  names and the rest row stay left.
- **Editable cells look like fields at rest** (the owner's rule: "where I can type, it
  is white / looks like a field"), also in "Whole week", which lost its grey tint and
  no longer looks read-only. Quiet border, compact height; hover and focus stay
  stronger. Days of another month are not fields. The vertical lines between the
  days were dropped - the fields make the columns; read-only numbers end exactly where
  the text of a field ends.
- **Input and sums are told apart:** "Whole week" is an input column (hairline and a
  little space before it); "Total" is a read-only column with a clear divider and a
  subtle read-only tint, and now also holds the week's figures (worked, overtime,
  share) under its name.
- **Year strip:** the thin line under the current month (not centred, not understood)
  is replaced by the month name in the accent colour, with "(current month)" in its
  tooltip and accessible name. Months without a mark no longer reserve the mark's
  space, so every name is centred in its pill.

## 2026-11-14 - Uncredited time line, one rule mark per day

- Month panel: one quiet clickable line "Uncredited time 0.84 h ›" under the four
  figures, only when the month has any; it opens the shared list of days
  (`@renderer/common` `UncreditedTime/`). A row opens the day: highlight in its week
  plus the day panel (the clock times are what the owner wants to check next).
- Day head: the existing break cup became the one rule mark of a day (cup for the break
  alone, clock when uncredited time or a core-time gap applies) with one tooltip line
  per item - rather than a second icon, so a day with both stays calm (the owner wants
  the core-time hint "very unobtrusive").
- Day panel: the frame notes use the new term ("Uncredited time: 15 min before
  06:45"); a settled day (hours entered by hand) says it is not counted; a muted "Core
  time not covered: 13:30-13:52" comes last.

## 2026-11-14 - Week table back to a calm grid; absences asked as "What was this day?"

Owner feedback on the week-card redesign (he keeps the cards and the labelled
figures):

- **No box around every cell.** "These little boxes - I liked the previous design
  much better. It looked a bit like an Excel table, but at least without a frame
  around every single cell." Hour cells have no frame at rest again; hairlines
  between the day columns and the rows make the table. Hover and focus still show the
  field.
- **White means "type here"** (his rule since the grey "Whole week": "where I can type,
  it is white"). Project rows x days and "Whole week" stay white; the header figure
  rows, "Total", the rest row and other-month days get the read-only tint. Header rows
  tinted (like a table header) rather than white, so the white block has a clear
  edge at the top as well. Today and weekend tints stay across all rows, as in the
  design he preferred.
- **Sums on the same line.** "In the Total column the week's sum is not at the same
  horizontal height as the sums of each day." Cause: the Total cells are size
  containers (for the over badge), and containment silently turns a subgrid into a
  normal grid, so the Total header cell had its own rows. The header cell now resets
  `container-type`; baselines measured equal at 1024 / 1280 / 1920, weekends on/off,
  panel open/closed.
- **"Like last week" removed** ("I will never book my hours like last week"): button,
  action, plan logic, texts, tests and docs.
- **Day panel absences** ("not intuitive at all"): choosing vacation while times were
  entered silently turned all worked hours into overtime; the "part of the day" field
  and "Several days..." were not understood; the override field ("the time system
  credited something else") was not understood either. Approved concept: one
  question "What was this day?" with Worked / Vacation / Sick / Flextime off.
  Part-day absences come only from a quiet missing-hours note ("4.25 h are missing on
  the target", Enter as vacation / sick) - vacation and flextime work the same for
  part of a day, only the account differs, and missing hours already go to flextime
  without any entry, so part-day flextime is no longer offered (old values stay
  readable and removable). A whole-day absence on a day with times or project hours
  asks first and names them; one undo step restores everything. Old data with both is
  never changed on load: it is shown with a note and a delete button.
- **Several days** is always visible under a whole-day absence with a preview (days,
  hours, remaining vacation) and now skips days with times or project hours instead of
  putting an absence on top of them (same rule for preview and action:
  `planAbsenceRange` in `@shared/rules`). "Until" starts at the open day (the owner's
  concept), not at the Friday.
- **Override field removed** from the panel; a later cross-check of the time
  system's statement will set `workedOverrideHc`. Existing values are shown as "Taken
  from the time system" with a reset; texts that said "entered by hand" now say
  "taken from the time system".
- **Decisions he might see differently:** the missing-hours note also appears for
  small gaps (e.g. 0.37 h on a normal short day) - the rule has no threshold; the
  right-click menu's Vacation / Sick / Flextime off asks the same question as the
  panel; confirming also removes worked hours taken from the time system; a
  whole-day absence day shows its name in the week instead of a badge and no rest
  figure.

## 2026-11-14 - Project colours: creation-order slots replaced

The stable slot rule for project colours (creation order + shared months) is
replaced by the owner's own choice with the category colour as default; see
`docs/history/projects.md` (2026-11-14). Vacation and sick can now be clock-time
lines in the day panel ("12:00-16:15 Vacation"); the rules are in
`docs/history/time-rules.md` (2026-11-14).

## 2026-11-14 - Timesheet polish 2: calmer absence switch, plain week numbers, result as a calculation

Owner feedback: "It must be intuitive and logical by itself."

- **No dialog before a whole-day absence.** The modal with its long red button
  ("Zeiten und Projektstunden löschen und Urlaub eintragen") overflowed and felt
  heavy. Now the chosen absence is selected and a notice appears right under "What
  was this day?": one sentence naming what will be deleted, "Delete times" (danger,
  compact) and "Cancel", and a quiet line pointing to the kind of a time line for part
  of a day (since vacation / sick can be clock-time lines, that is the answer to
  "only part of the day", replacing "stay with Worked and enter the missing hours").
  The waiting choice lives in the timesheet UI store (`pendingAbsence`), so the day's
  right-click menu uses the same notice: it opens the day panel on that day. Focus
  goes to Cancel (the safe answer, like the old dialog's default); Escape cancels
  without closing the panel. The button says "Delete times" also when project hours
  go too - the sentence names them; only a day with project hours and no times says
  "Delete project hours". Old data (whole-day absence AND times) keeps its note, whose
  button now deletes at once: the note already names what is there, and undo
  restores it - a second question would only repeat the note.
- **Several days** (`AbsenceRange`) had no dialog: it skips days with times and never
  deletes anything, so nothing changed there.
- **Collapsed week line without labels:** only "40.57 h  +2.07  70%", each named by
  its tooltip. The narrow mode that dropped labels and the per-language column widths
  are gone (numbers only, one width for both languages).
- **Day result as a calculation:** stamped time, cut and break in "h min", the sums
  in decimal hours; "Credited by the rules" as a separate line went away (it
  duplicated Worked) and became the grey remark under Worked. Zero deductions are left
  out: the rule sentence below already says "Break of 35 min - nothing deducted", so a
  "− 0 min" line would only add noise. The calculation continues to the overtime
  (Worked, − Target, = Overtime) so the second sum is visibly a sum too; the absence
  figure moved into Target's remark ("after 4.25 h absence") because Target already
  has it deducted. Doctor's visits are a deduction line in minutes (doctorHc is
  minutes rounded to hundredths, so the way back to minutes is exact). With worked
  hours taken from the time system, the rule result stays visible as a sum line
  followed by the taken value with "reset", so nothing appears to not add up.
- **No clock-like durations on the Timesheet:** the day tooltip says "Clocked 9 h 18
  min" instead of "9:18". `useFormat().minutes` already existed ("13 min", "1 h 15
  min") and is used; `duration` ("1:05") stays only in the Settings example.
- **Uncredited list:** days in minutes, the total as "50 min (0.84 h)". Not "=": the
  hours are the sum of the days' rounded hours (unchanged, so the month panel link,
  Insights and the SAP check keep their value), and 25 + 25 min gives 0.84 h that way
  while 50 min alone would be 0.83 h.


## 2026-11-17 - Split weeks show the neighbouring month's days (placeholders reversed)

Since 2026-11-13 a week cut by the month boundary showed only this month's days; the
other month's weekdays were empty, tinted placeholders (an interim choice of the
calendar-month change, kept because the segment is what is summed and booked). The
owner found that odd: "When I expand a week I should see all its days, and it is fine
for me if I then see some days in two months." His decisions:

1. **Sums stay for this month's part only.** Total, Whole week (week-level hours stay
   keyed by the segment), the rest in Total, the header figures and the collapsed line
   are unchanged - they must agree with the month panel and with SAP booking per month.
2. **The other month's days are fully editable.** They are the same stored days; a
   change shows in both months.

How it was done:

- **Set apart without the read-only look.** The read-only tint means "nothing to type
  here", which is no longer true. A flat tint would read as weekend / holiday, so the
  column gets fine diagonal lines (`--color-other-month-hatch`, a background image on
  top of the column's own tint) and muted text; the day head adds the month ("Mo 28.
  Sep") and its tooltip starts with "Belongs to September - counts there". In a narrow
  column the weekday drops out first ("28. Sep"); the date never overlaps the next day.
- **Total and Whole week say what they cover** in a split week (tooltips "Sum of 1 - 2
  Oct - ..."). No extra text line, no boxes.
- **Fill the rest of an other-month day** is capped by the rest of the segment that
  day belongs to (the other month's, with its week-level hours), not this one's. The
  data action already worked that way (`fillDayAmount` looks up the day's own
  segment); the hint "Rest 2.85" of the cell now uses the same number
  (`logic/splitWeek.ts`), so the cell adds what it adds in its own month.
- **Bulk actions stay with this month** (review of the planning chat): "Fill the rest
  of every day", "Clear row" and the week menu's "Clear all allocations" act only on
  the segment's days and its week-level hours. The other month may already be booked
  in SAP and the owner works month by month, so an October action must never
  silently change September hours, and "fill every day" must match the sums, which
  count only this month's part. A row that keeps September hours after "Clear row"
  simply stays ("counts there"). The week's clear question names the range ("Week 40
  (1 – 2 Oct)") and, in a split week, says the other month's hours stay. Single cells
  and a cell's own fill still reach the other month's days. (A first version cleared
  every shown day so that "Clear row" would not look broken; reversed in review.)
- **The link to the other part ("28 - 30 Sep in September") was removed:** the days
  are visible now, and the line is calmer without it.
- A neighbouring month's weekend day with data is shown like any weekend day with data,
  so the reserve for narrow weekend columns now looks at the month's whole weeks.

## 2026-11-25 - "More ▾" for the rare whole days (training, short-time work)

- "What was this day?" keeps its four everyday answers and gets a last segment
  **More ▾** with a small menu (Training, whole day; Short-time work), as in the
  approved sketch (section 5 of `docs/design/old-years-import/`). Both are rare (old
  years), so they do not get segments of their own. Built into `SegmentedControl`
  (`more`) so the track, keyboard and selected look stay one control; the menu marks
  the chosen one with "✓" like the day menu does.
- **Fitting 380 px in German:** "Gearbeitet | Urlaub | Krank | Zeitausgleich |
  Kurzarbeit ▾" was about 30 px too wide with the normal segment padding. With "More"
  the segments use 4 px side padding, and only the More segment may shrink (its name
  ends in "…"); the content line below always names the choice in full. Considered:
  a second row or dropping the arrow - rejected (the sketch shows "Kurzarbeit ▾").
- The interval kind dropdown is a native select; its line between work and time away
  is an `<hr>` inside the select (Chromium shows it as a separator). The field stays
  112 px wide so the note keeps room; a cut name ("Passive Reisez…") has the full
  name as tooltip.

## 2026-11-25 - The "SAP" mark replaces the rule mark

A day that keeps SAP's value where SAP credited differently shows a small quiet
"SAP" mark (outlined, muted, tiny capitals) where the cup / clock rule mark would
be, never both: at most one mark per day, and SAP's value is what counts that day.
The rule sentences stay in the day tooltip and the day panel. Not a warning colour:
SAP's value is binding for the past, nothing is wrong. In the narrowest columns (1024
px with the day panel open) the wider mark does not fit next to "Mi 18."; the title
line then drops it like the month of a split week's other day (`titleFit`), rather
than running into the next day; the day tooltip still names SAP. The day panel keeps
the calculation and adds "Nach deinen Regeln" + "[SAP] Aus SAP-Zeitnachweis
übernommen" with the reason and "zurücksetzen" directly below (variant A of the
sketch; variant B with two columns was not chosen).

## 2026-11-26 - The week covers the days (rest row), split weeks name their part

**Problem (owner):** booking a week only in "Ganze Woche" left the full hours in the
rest row under every day, although they were booked; with Monday exact and the rest
in the week column, Monday should stand on its own and only Tuesday - Friday be
covered; and the week column had no rest of its own.

**Decision (owner, 2026-11-26): "the week covers the days" - display only.** Storage
does not change: week-level hours stay week-level hours, nothing is written onto the
days. In the rest row the segment's week-level hours (all projects) cover the days'
positive rests - first the days without any own project hours, then the others, in
proportion to the rests (largest remainder in hundredths) - and every day shows what
is really still open; the Whole week cell of the rest row shows the segment's open
rest. Over-assignment rules stay: a day is "over" only by its own project hours; week
hours beyond all open rests are the week's excess (badge in Whole week and Total).
Fill the rest, the "Rest" hint and the day panel ("Über Ganze Woche abgedeckt") use
the same open rest, so they never contradict the grid; month panel, Booking and
Insights are per segment / month and unchanged.

**Rejected:** really spreading the week hours onto the days - it loses "I don't know
which day" and fits SAP imports badly (a calendar-week import is spread over week
parts, not days).

**Details decided while building:**
- The Whole week rest cell shows the over badge only for week hours beyond everything
  the days have open (its own excess); a day over by its own hours keeps its badge
  on the day, Total shows the segment's net over-assignment as before.
- A day of a split week uses its own part's week hours, also in the other month's
  card, so it shows the same rest in both.
- "Fill the rest of every day" works out each day's open rest before filling: filled
  one after the other, the first day would get own hours and the week would move
  its cover onto the others, leaving hours unfilled.
- Filling a single partly covered day gives it own project hours; the cover then
  moves to the days without own hours (by the rule above). Accepted: it follows the
  owner's "Monday stands on its own" rule.

**Split weeks, made visible (owner: "keep it, show it more clearly"):** Whole week of
a split week stays this month's part only. Its column head now names the part below
the name ("Ganze Woche" / "1. – 4. Okt"), small and quiet, on the Worked line, which
is empty in that column - a second line inside the title line made the whole header
taller and the range broke into two lines at 1280 px. The SAP bookings preview says
for a calendar week across two months how much goes to which month ("KW 40 →
September 17,66 h · Oktober 62,34 h"; a month that gets nothing is left out).


## 2026-11-26 - Change the project of a row (sketch part 3: 9A, 10A, 11A)

Owner: "When I booked hours on the wrong project and only the project must change,
I want to click into the field and change it." Decided in the sketch
`docs/design/kind-colours-and-insights/`: the name is itself the field (9A: click,
F2, row menu), only this week row moves - this month's days and Whole week (10A),
a target with a row is merged (11A).

**Details decided while building:**
- **Booked hours:** booking records are never changed. After the move the old
  target's booked items stand against 0 h, so the week / month / Booking show
  "changed after booking" exactly as if the row had been cleared and the hours
  typed again for the new project; the new project's hours count as not booked.
  The one question before the move names the rebooking ("Plant Alpha −6 h, Plant
  Beta +6 h"). Booked hours of the merge target do not trigger the question (its
  booked hours stay; it only gets hours added).
- **Merged notes:** both kept, the target's note first, the moved one on a new line
  (cell notes are multi-line text); equal notes are kept once.
- **Row place:** the stable row order now lets a row that replaces exactly one other
  row take its place (`stableOrder`), which also makes undo / redo of a swap keep
  the place. In a split week the old row stays (the other month's hours), so the
  timesheet UI remembers where the new row goes (right below it, `rowPlace`).
- The old row is not kept as an empty row with its amber booked dots: the week's
  "Nach dem Buchen geändert" mark and Booking already say what to rebook, and an
  extra empty row would contradict "the row stays at its place".
- The "Now" line (the target chosen now) sits under the search like the sketch, as
  a group of the shared picker (`currentKey`), shown only while nothing is typed.
- Picking an archived project restores it first (separate undo step, as in Add
  project); Undo of the swap leaves it active.

## 2026-11-26 - Booked state per week, row labels, Whole week = Total (sketch 1A-7A)

Owner: the green dots in every booked cell are restless, and the week itself does not
say it is booked; a sub-position named by its number showed the number twice and a
narrow column lost the receiver; Whole week and Total had different widths on a large
screen. Decided in the sketch `docs/design/booked-and-row-labels/` (1A-7A, 5A with the
whole receiver grey).

**Details decided while building:**
- The week's word sits in the bar cell after the alarms (not in a separate grid
  column): the bar takes the rest, so the words still end at the same right edge in
  every line, and the line's grid (and `--ts-line-min`) stays as it was.
- Shortening is measured (`useFit.ts`: after every render and on size changes,
  `data-fit` steps in CSS), because what fits depends on which additions a week has;
  a pure container query could not know that.
- The "speaking" header uses one text for booked and partly booked weeks ("· was du
  änderst, buchst du in SAP um") - a longer text for partly booked weeks was dropped
  by the fit rule at 1280 px most of the time. When the header is too full the
  addition drops first (the sketch's rule), the green tint stays.
- The toast after changing booked hours comes only when a booked cell first moves
  away from its booked hours and the week does not say "Geändert" yet
  (`isFirstBookedEdit`); typing on, or more changes in an amber week, stay quiet.
  Raising a booked cell (5 h booked, now 6 h) makes the week "Teilweise gebucht" by
  the shared rules (the extra hour can be booked on top) - the cell still gets the
  amber dot ("Gebucht 5 h, jetzt 6 h"), because it differs from what was booked.
- A cell's ring needs its own segment to have bookings (a day of the neighbouring
  month uses that month's segment).
- A project without a name but with a sub-position shows its full receiver once, in
  the name's place (as before), plus the sub-position's name when it says more.
- Whole week = Total = clamp(76, day, 96) px - except where the days are already at
  their 52 px floor (day panel open on a small window): there the pair follows down
  to 64 px, so the week list needs exactly the room it needed before (52 + 76 =
  2 x 64) and scrolls sideways no more than before.
- `ChangedMark.tsx` was replaced by `BookingState.tsx`.

## 2026-11-26 - Passive travel time is shown as a business trip

The owner does not need "Passive Reisezeit" ("a business trip is a business trip;
passive travel time is on my per-diem sheet"). It is gone from the kind drop-down and
shows as "Dienstreise" everywhere the app presents the owner's day kinds (drop-down,
badges, tooltips, day menu, Insights, GFOS preview, the old-years import's "kinds of
days"). The stored kind `passiveTravel` stays in the types, parsers, rules and
validation: old data must load, and the SAP statement check needs it ("Ist.o.pRZ"
leaves passive-travel stampings out of the frame-cut comparison). The SAP check's own
texts still say "Passive Reisezeit" where they describe what SAP printed.

- The drop-down shows passive travel as "Dienstreise" without changing it; the
  `Select` fires no change for the value it already shows, so the stored kind only
  changes when another kind is picked (the difference is invisible to the owner).
- The day menu now switches passive-travel intervals with the other work intervals:
  otherwise "set the day to Office" would leave lines that still read "Dienstreise".
- The import preview's `labelDays.businessTrip` counts days with only passive travel
  too (each day once); `labelDays.passiveTravel` stays as data and is no longer shown.

## 2026-11-27 - Whole-day absence vs. a taken-over worked value; vacation year in "several days"

From two independent reviews of 0.5.2:

- **A taken-over worked value is work.** A day from the old workbook with 8.50 h
  taken over and no clock times could be switched to a whole-day vacation without a
  question; the value stayed and gave +8.50 h phantom flextime. `hasWorkEntries` now
  includes `workedOverrideHc` (also for training: the taken-over value replaces the
  training credit, both cannot stand). Single day: the same notice as for clock times
  ("... the 8.50 h worked that were taken over will be deleted", "Delete hours taken
  over"); several days: such days are skipped and named, like days with times.
- **"then X h left" uses the vacation year.** The preview read the calendar year of
  the open day and summed the vacation change only for that calendar year. With the
  owner's vacation year from 1 September a July range showed the next vacation year's
  balance. `planAbsenceRange` now returns the change per vacation year
  (`vacationYears`); a range across 1 September names both years.
- **A weekend-only week segment "changed after booking" stays visible** even with
  weekends hidden (`logic/shownSegments.ts`), so its amber note is not lost.

## 2026-11-30 - Training no longer offered; absences reordered; "Edit project" in the row menu

- **Training is no longer a choice** (owner): not in the interval kind select, not
  behind "More" of "What was this day?", not in the day menu. The type, the import
  code and existing data stay: an interval or a whole day of training still shows
  and counts as before; the select lists Training only while it is the interval's
  current kind, "More" only while the day is a whole day of training. Switching away
  works as usual; nothing converts old data.
- **A new line after a training line starts as office** (it kept training before):
  otherwise "Add interval" would create new training lines.
- **Absences in the kind select:** Flextime off, Vacation, Doctor's visit, Sick - the
  owner's order (most used first). The segmented control at the top keeps its order.
- **"Edit project" goes into the existing row menu** (no second button next to the
  name): the ⋯ button already shows on row hover and keyboard focus. It opens the
  Projects screen with the edit dialog (`goTo('projects', { projectId })`), as
  Insights' project panel does. Back already brings the Timesheet back as it was
  left (month snapshot, open weeks in the UI store, scroll position); a navStore test
  now covers this round trip.

## 2026-12-02 - Each day's share on projects next to its mini bar

- **The day's percentage labels its own bar** (owner: the bars alone were confusing).
  It is the day's own project hours / its worked hours, rounded with `sharePct` and
  written with `fmt.percent`, like the week's share in Total. Week-level hours
  ("Whole week") are not spread into it, because the bar does not show them either;
  a week with mostly Whole week hours therefore shows low day shares and a high
  week share. If that confuses, the bar and the number should change together.
- **Nothing on a day without worked hours** (the week's share shows nothing then,
  too); a day with hours but none on projects shows "0 %", as the week does.
- **Over 100 % has no warning colour**: the week's share has none either; the rest
  row's over badge already marks the day.
- **The number keeps room for "100 %"** (`min-width: 4.5ch`, two-digit values all
  end alike; "100 %" and more take 3 px of that day's bar). The clickable day now
  fills its cell (`grid-template-columns: minmax(0, 1fr)` on `.headCell`), and the
  bar line may use the day's left padding, so the bar keeps about 20 px with seven
  days at a 1280 px window.

## 2026-12-02 - "Whole month" card: a typed month total spreads into Whole week

Owner's decisions on sketch `docs/design/round-y/month-booking.html`: 1b, 2a, 3a, 4a.

- **No month-level hours in storage (1b).** The card adds up days and Whole week and
  writes only Whole week (`applyMonthSpread`, one `commit`, so Undo takes the whole
  spread back). Variant A (own month hours) would have needed a third level
  everywhere (rest cover, booked state, SAP import, Insights), and the week's share
  would no longer have matched the month's.
- **Spread by the free rest (2a), not by worked hours** like the SAP bookings import:
  by worked hours a nearly full week gets "over" although the month still has room
  (sketch: KW 42 1,55 over with 8 h free). Only the excess beyond the month's rest
  goes by worked hours - then "over" is unavoidable and shown as usual.
- **Only the difference is spread**, so hours already in a week stay where the owner
  put them. Lowering takes back only out of Whole week, in proportion to what each
  week has there; day hours are never changed. A total that would need day hours is
  refused in the field with the reason (useRefusal), not partly applied.
- **Booked weeks (3a)** = segments with any booked hours (`booking !== 'none'`,
  partly booked and changed included): adding there would only create work in SAP.
  When nothing else can take it, the card asks first instead of refusing (the sketch's
  "trotzdem verteilen?"); lowering then empties the open weeks' Whole week first and
  takes only the remainder from booked ones. A month whose only open weeks have no
  work and no rest counts as "nothing free" too, so the hours do not all land in, for
  example, a vacation week.
- **The preview is a line below the card**, not a popover, as in the sketch; it reuses
  the field's draft (`HoursInput` got `onDraft`, `acceptValue`, `refusalReason`).
- The week cells of the card are read-only and open the week on a click; editing a
  spread number happens in the week (owner: changing a spread number afterwards is
  normal week editing).
- "Expand all / Collapse all" leave the card alone (it is not a week); its open state
  is its own, per month and session.

## 2026-12-02 - Round Z: day bar layout, the month card's row menu, removing a row

Owner's requests after 0.5.13, and the rule for every later change: when two places
offer a very similar function, they behave completely the same (menu entries,
shortcuts, questions).

- **Day bar and percentage.** The bar used the day's left padding (2-3 px from the
  edge) and sat 2 px from the number; "100 %" was wider than the reserved 4.5ch, so
  bars of full days were 3 px shorter. Now: the same padding on both sides as the
  numbers, an 8 px gap, and the number's box sized by an invisible "100 %" in the same
  grid cell (exact in both languages, no `ch` guess). The bar hides below 32 px
  instead of shrinking: a container query on a box around the bar, because the day
  cell itself is a subgrid and a size container would switch the subgrid off (the
  same reason as for the Total head). 32 px (master review, owner: "do not shrink it
  needlessly"): a 22 px bar at a 1280 px window was still a sliver, so it hides there
  and at 1024 px; at 1440 px (46 px) and wider it shows.
- **One row menu for weeks and the month card** (`week/RowMenu.tsx`): the caller says
  what each entry does in its place. The month card leaves out *Fill the rest of
  every day* - the card only works through Whole week (1b) and it would write into
  booked weeks the card otherwise leaves alone (3a). Its *Fill the rest as week
  hours* is the month spread with the open weeks' rest as the new total, so booked
  weeks are handled exactly as when typing a total. The name field and F2 got shared
  too (`RowProjectSwap` takes the note and the pick from the caller), so the month row
  has the full "Change project" (all weeks of the month, one undo step).
- **Remove row.** An empty row goes without a question (toast with Undo only - there
  is no data change, so no undo step); a row with hours asks with the owner's wording
  and deletes as one undo step. Booked hours: *Clear row* never asked about them
  (booking records stay, the week shows "Changed after booking"); Remove does the
  same and only names them in the question it asks anyway. Why rows came back: a row
  is shown while it has hours or is in the rows added by hand (`added`), and *Clear
  row* / typing in Whole week add it there on purpose so an emptied row stays while
  typing. Remove takes it out of that list (and, from the month card, out of the
  open weeks' lists). A split week's other-month days keep their hours (like Clear
  row and Change project), so a row with hours only there cannot be removed.
- **Undo brings a removed row back at its place**, not at the end: `RowPlace` got
  `before` (for a first row), and the month removal uses the open weeks' registered
  row order (`weekRowsOf` in `state/gridFocus.ts`).
- The month card's *Clear row* now keeps the emptied row like the week's does (it
  would otherwise vanish, since the month card only shows rows with hours or added).


## 2026-12-02 - Round AA: the month card built from the week card, a small day bar, Clear row asks for booked hours

Owner's rule: similar things look, read and work exactly the same everywhere. The
"Whole month" card of round Y/Z was a look-alike with its own header CSS: three
cramped lines, worked hours neither bold nor large, no Overtime line, a Month column
that took all the room left (the weeks were as wide as days, so with fewer weeks
than days the 1fr column grew), and no Total.

- **Built from the week's parts, not copied.** The header row is the week's
  (`DayHeaderRow.module.css`, five subgrid lines, `HeadCaptions`); a week head is a
  day head (`week/HeadCell.tsx` is the shared frame, `HeadBarLine` the shared bar
  line, the same `DayHeadCell.module.css` classes for title, value and overtime); the
  two right heads are the week's (`InputColHead`, `TotalHead`); rows and the rest row
  use `GridRow`. A change to a week's look now changes the month card too.
- **Column widths:** Whole month and Total are exactly `--ts-pair-w` (a week's Whole
  week and Total), so they stand right below them; the weeks share the room of a
  week's days (`minmax(0, 1fr)` each) - with five weeks they are exactly as wide as
  days. (Fixed `--ts-day-w` weeks plus an empty filler column were considered: it
  would leave a blank gap in every row.)
- **What has no direct counterpart** keeps its place with the month's value:
  - Total of a project row repeats the month total - the month has no hours of its
    own besides its weeks, so the Whole month field and Total always agree. The owner
    asked for the column, and an empty Total would look broken.
  - Rest row under Whole month: what a new month total could still spread without
    any week going over (the weeks' free rest added up) - the counterpart of a
    week's open rest under Whole week. Total: the month's rest or over badge.
  - The week head's badge line carries its booked state ("✓ Gebucht") - the title
    line could not hold "✓ KW 47 16.–20." in a 98 px column (1440 px window), and the
    collapsed week line shows the same word.
  - The days of a week ("9.–13.") show only when every week column has room (a
    container query on the title line; the columns are equally wide), never in some
    columns and not in others.
  - The collapsed month line shows the month's range where a week has its range
    (the project count moved into the accessible name) and the month's booked state
    where a week shows its own (`combinedBookingStatus`).
  - The week cells of a project row stay on the read-only tint (they cannot be typed
    into - "white means type here"); only the Whole month column is white.
- **The day bar** (replaces round Z's "7 px room, 8 px gap, hidden below 32 px"): the
  owner still found it too wide and too close to the column edge. It is now at most
  36 px long and stands right before the percentage (bar + number end where the
  numbers above end), so the room on the left grows with the column instead of the
  bar. 6 px gap, at least 6 px extra room on the left; hidden below 16 px - a short
  bar of fixed length reads as a deliberate element, unlike round Z's stretched
  sliver, so it may stay at 1280 px (18 px) and 1024 px (23 px).
- **Clear row asks for booked hours** (owner's yes): same dialog and wording pattern
  as Remove row, but only when some of the hours are booked in SAP - clearing plain
  hours is exactly what the user asked for, and a question every time would be noise.
  Booking records stay untouched (the week then shows "Changed after booking"), as
  before.
- `DayHeadCell.tsx` (222 lines) was split while in it: `HeadCell`, `HeadBarLine`,
  `DayMark`.
