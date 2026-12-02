# Timesheet

The main screen: assign each day's worked hours to projects, one month at a
time. Code: `src/renderer/features/timesheet/`. Decisions: `docs/history/timesheet.md`.

## What the user sees

The screen always shows **exactly one month** - nothing scrolls endlessly.

- **Year strip** (stays at the top while scrolling): previous / next year, **Today**,
  and the twelve months. The selected month is a pill; the month that owns today's
  week has its name in the accent colour (also when another month is selected; its
  tooltip and accessible name add "(current month)"). A month carries at most one quiet mark:
  a **check** when everything on projects in that calendar month is booked in SAP, a
  small **dot** when it has worked hours not booked yet, nothing without data. The
  tooltip says the month's worked hours, share on projects and booked hours. A month
  without a mark reserves no room for one, so every name is centred in its pill.
- Opening the screen selects the month of today's week. Another screen can ask for a
  day (`goTo('timesheet', { date })`): its month is selected, its week opened and the
  day briefly highlighted. With `wholeWeek: true` (SAP Booking's "Whole week, Week 46"
  source links) the **Whole week** column of that week is highlighted instead of the day.
- The months never overlap: when the day panel leaves too little room beside the year
  controls, the months take a row of their own (two rows of six on a very narrow window).
- **Top bar:** the **Weekends** switch (`settings.ui.showWeekends`). When the
  Timesheet was opened through a link from Booking, the SAP check or Insights, a quiet
  **Back to Booking** ("Zurück zur SAP-Buchung", "Zurück zum SAP-Abgleich", "Zurück
  zur Auswertung") link sits before it; it returns to that screen as it was left and
  disappears once the user goes elsewhere via the sidebar (`BackLink.tsx`, rules in
  `docs/features/app-shell.md` > Back and forward). Back / Forward bring the Timesheet
  back at the month it showed when it was left.
- **The screen keeps its place for the session:** opened through the sidebar or
  Ctrl+1 it comes back exactly as it was left - the month, the expanded weeks, the
  open day panel with its day, the scroll position (rules in
  `docs/features/app-shell.md` > "Every screen keeps its place"). The day panel stays
  open while other screens are visited; only a waiting "delete times?" question in it
  is dropped. A **link that asks for a day** (`params.date`, from Booking, the SAP
  check, Insights, an import) still opens that day's month and week, and arrives
  without the day panel (it showed some other day). **Today** still goes to today's
  month. After an app start the Timesheet opens at today's month.
- **No projects yet:** a banner links to the Projects and Import screens.

### "Target", "Worked", "Absence", "Overtime" on this screen

The owner's figures (`docs/features/time-rules.md`): **Target** = schedule minus
vacation, flextime off, sick leave, doctor's visits and public holidays; **Worked** =
time actually worked (doctor's visits excluded) - the only time that can be assigned;
**Absence** = vacation + doctor's visits + flextime off + sick; **Overtime** = Worked -
Target (`overtimeHc`, earned overtime; a flextime day off shows 0 here while the
flextime balance in the top bar drops). The day panel adds a "Flextime balance change"
line when it differs. Overtime is shown at every level - day, week and month - signed
and without needless zeros ("-0.13", "+1.95"): **positive values in the success (green)
text colour, negative ones in the danger (red) text colour**, normal weight; zero stays
neutral (`week/OvertimeValue.tsx`). Days without time data (future days, today before
clocking, a forgotten day), holidays and full-day absences that come out at zero show
nothing. Only days with time data count - also for the target shown next to it - so
Worked - Target = Overtime always adds up.

### Rest and over-assignment

Hours not on a project are normal: they stay on the own cost center and are shown
muted and neutral ("Rest, stays on cost center"). Assigning **more hours than were
worked** is the one thing the owner must never do; it is shown as a **filled danger
badge** (light text on the solid danger fill, medium weight, alert icon) reading
"0.5 over", tooltip "More hours assigned than worked" (`week/OverBadge.tsx`). It is
never cut off: in a narrow column (Total, a day) it wraps between the number and the
words ("123.45" / "over", "9,73" / "zu viel"). It
appears in a day's rest cell (day over-assigned), in the Whole week rest cell (more
week-level hours than the days have open), in the Total rest cell, the expanded
week header and the collapsed week line (segment `overAssignedHc > 0`), in the month
panel ("Assigned too much", month over-assigned) and in the day panel's result. In the
expanded week header it never shrinks or wraps (the actions give way). In a
narrow column the icon is dropped, the text stays. Nothing else on the screen uses
this filled style.

### The labels of a day

The owner works with these kinds (colours in `logic/kindTones.ts`, names in the
dictionaries `days.<kind>`, German: Büro, Homeoffice, Dienstreise,
Schulung, Urlaub, Zeitausgleich, Kurzarbeit, Arztbesuch, Krank, Sonstige
Abwesenheit):
**Office**, **Home office**, **Business trip**,
**Vacation**, **Flextime off** (his "Zeitausgleich"), **Short-time work**
("Kurzarbeit", only as a whole day), **Doctor's visit**, **Sick**. Data with the old
`otherPaid` absence shows "Other absence". **Training** is no longer offered as a
choice (owner's decision 2026-11-30): intervals and whole days of training that old
data or imports have keep working and showing (badge, result line, Insights), and
the kind select and "More" list it only while it is the current value. How the new ones count:
`docs/features/time-rules.md` ("Business trip, travel, training, short-time work").

**Passive travel time is not one of the owner's kinds** (owner's decision 2026-11-26:
"a business trip is a business trip"). Intervals stored as `passiveTravel` (from GFOS
pastes, old SAP statements, older data) keep that stored kind - the SAP check needs it
("Ist.o.pRZ" leaves passive travel out) - but everywhere the timesheet shows a kind
they are a **Business trip**: the kind drop-down (`shownIntervalKind`; it is never
offered as a choice, and the stored kind stays until another kind is picked), the
badges, the day panel subtitle, the day tooltip, the day menu's tick (switching
the day's work switches passive travel too) and Insights' business-trip days
(`INTERVAL_KIND.passiveTravel = 'businessTrip'`).

- Kind of a clock interval: Office (`office`), Home office (`homeoffice`), Business
  trip (`businessTrip`) - the places of work, all counted like office -, then after a
  thin line Flextime off (`flextime`), Vacation (`vacation`), Doctor's visit
  (`paidAbsence`), Sick (`sick`) - in this order in the day panel's kind drop-down
  (the app's `Select`, `intervalKindOptions`; the line is `separatorBefore`). Every
  kind carries its colour mark, in the list and in the field (`kindMark`): time away a
  dot in its colour, the places of work - whose colours are pale - a dot with fill and
  edge like the legend swatches of Insights' "The year in days": Office white with the
  worked edge, Home office pale blue, Business trip apricot (owner's decision
  2026-11-30). Training (`training`, counted like office) is listed after the places
  of work only when it is the interval's current kind (old data, imports; white like
  office) - it can no longer be picked newly. So part of a day can be
  entered as clock time ("12:00-16:15 Vacation"). A vacation / sick interval counts
  exactly like a part-day absence of the same hours (`docs/features/time-rules.md`).
  The kind field is narrow: a long name ("Zeitausgleich") is cut, its tooltip
  shows it in full; the open list is wider than the field and shows every name whole. A new line keeps the kind of work of the line before (home
  office, business trip; after passive travel time it is a business trip; after a
  training line it starts as office).
- Whole-day / partial absence: Vacation (`vacation`), Sick (`sick`), Flextime off
  (`flextime`); behind "More" the rare whole day Short-time work (`shortTime`). A
  whole day of Training (`training`: its target counts as worked) and "Other absence"
  (`otherPaid`) are no longer chosen newly: a day that has one keeps it (training is
  then listed behind "More", `moreDayChoices`; other absence as its own segment) and
  can switch to another answer or clear it.
  The day panel offers part-day absences only as Vacation or Sick (through the
  missing-hours note); a stored part-day flextime stays readable and removable.
- Each day in the week grid shows a small quiet badge for everything that is not plain
  office work ("Home office", "Business trip", "Training",
  "Vacation", "Sick", "Flextime off", "Doctor's visit", several if they apply;
  `dayBadges`). A plain office day has none. A whole day of training keeps its hours
  and shows the badge "Training"; a whole day of short-time work shows its name where
  the hours would be (like vacation). The same badges sit in the day panel's
  subtitle.
- **Day badges in a narrow column** (round AA3): when a day (or a week of the "Whole
  month" card) is narrower than a badge's name needs, the badge shows the kind's icon
  in its colour instead (house = Home office, briefcase = Business trip, cap = Training,
  palm = Vacation, hourglass = Flextime off, clock with arrow = Short-time work,
  stethoscope = Doctor's visit, thermometer = Sick, crossed calendar = Other); the
  month card's "3 days vacation" becomes palm + "3". A whole day off's name where the
  hours would be ("Zeitausgleich") does the same. The day's tooltip names the kinds
  (the week's tooltip names the vacation days) and screen readers read the name.
  CSS only (`week/KindFit.tsx`, `KindFit.module.css`): the badge line and the hours
  line are size containers, and names switch by length group at measured widths.
- **One colour per kind** (owner's decisions 2026-11-26 and 2026-11-27,
  `docs/DESIGN.md` "Kinds of a day"). An absence's colour says which account pays it:
  Vacation leaf green (vacation account), Flextime off violet (flextime account), Short-time
  work olive (its own colour), Sick and Doctor's visit rosé (health, no account), "Other
  absence" neutral grey. Places of work: Home office a quiet pale-blue badge, Business trip
  (also passive travel) an apricot badge, Training a quiet grey badge; they never tint
  a column. The same colour as a whole day of that kind in Insights' "The year in
  days". One colour per kind everywhere: the badges, the tinted column of a whole day
  off and its name, the collapsed week's band and "2 days vacation" badge, the selected
  answer of "What was this day?", the dots of the month panel's Absence breakdown and
  of the day menu (absences only), and the marks of the day panel's kind select
  (every kind; the places of work with fill and edge, see above). The year strip gets
  no new mark.

### Which weeks belong to a month

The month view is strictly the **calendar month**. A week that spans two months
appears in both, each time with only that month's days - a **week segment**
(`weekSegmentsOfMonth` in `@shared/calendar`). Example: 1 Oct 2026 is a Thursday, so
October starts with week 40 = 1 - 4 Oct, and September ends with week 40 = 28 - 30 Sep.
A segment is identified by its first date (the **segment start**), which is also the
key of its week-level hours, its expanded state and its added rows. All sums of a
week card (Total, Whole week, rest, header figures, collapsed line) cover only the
segment - matching the month panel and SAP booking per month. An **expanded** split
week still shows the neighbouring month's days, set apart and fully editable (see
"Split weeks" below), so the owner sees the whole week; those days then appear in
both months.

### Month header and weeks

"October 2026  Weeks 40 - 44" (the first and last week actually listed - a hidden
weekend-only week is not named; such a week is hidden only while weekends are off and
it has no data, no "Whole week" hours and no booking state - one "changed after
booking" always stays visible, `logic/shownSegments.ts`), with one toggle on the right: **Expand all** while at
least one week is collapsed, otherwise **Collapse all**. Below, **each week is its own
card** (surface, hairline border, large radius) with a gap to the next one on the page
background - collapsed and expanded alike. There is no column header: every figure
carries its own small muted label. The week containing today has an accent border and
the words **this week** (in the accent colour, like the current month; dropped first
when the list is narrow).

- **Collapsed week = one line:** "Week 40", the segment's real range ("1 - 2 Oct";
  through the weekend only if it has data), "this week" for the current week, a
  **split bar** of the week's worked hours by project (rest in the neutral track
  colour; the over badge next to it when the segment is over-assigned; then the
  week's **booked state**, see below), then **only the numbers**: "39.2 h   +0.7   91%" -
  worked hours, overtime and the share on projects (hours on projects / worked
  hours). Each has a tooltip with its name ("Worked", "Overtime: Worked 39.2 h,
  target 38.5 h (absences ... deducted)", "On projects"); the unit "h" and the sign
  already tell them apart. The figure columns have fixed widths (the same in both
  languages), so the numbers line up from card to card. A week without any times shows one quiet **no times yet**; a week
  that is entirely off - every working day a holiday, a whole-day absence, or a day whose
  target is filled by vacation or sick intervals (counted as that kind) - shows a
  **band** where the split bar would be, in the colour of its most frequent kind (the
  holiday grey for holidays only), with all names and the number of working days
  ("Vacation · 5 days", "Vacation, Holiday · 4 days"), and a quiet dash as Worked. A
  week with single whole vacation days keeps its bar and adds a small green badge
  "2 days vacation" after it (also a future week with planned vacation and no times
  yet; only vacation gets this badge). Click (or Enter / Space)
  expands it; several weeks can be open. All texts of the line share one baseline.
- **Booked in SAP** (owner's decisions 1A-4A, 2026-11-26; sketch
  `docs/design/booked-and-row-labels/`): **the week says its state with one word, a
  cell speaks up only where it differs.** (Until then only the amber "changed" mark was
  shown per week, and every booked cell had a green dot.) The state is the segment's
  (`segmentBookingStatusOf` in `@shared/booking`; day hours and Whole week hours count
  alike) and is shown by `week/BookingState.tsx` - text with an icon, no box:
  - collapsed line, after the alarms in the bar cell: **✓ Gebucht** (green), **◐
    Teilweise gebucht** (muted, green icon), **Geändert** (amber, alert icon);
  - expanded header, right after the range (and "this week" / the over badge): **In SAP
    gebucht**, **Teilweise gebucht · 4,5 h noch nicht**, **Nach dem Buchen geändert · in
    SAP umbuchen**;
  - not booked: nothing (the normal case of a new week).
  - Tooltip (`week/BookingStateTip.tsx`, details from `logic/weekBooking.ts`): booked -
    "40 h in SAP gebucht" and the SAP document numbers; partly booked - "33,94 h gebucht,
    4,5 h noch nicht" and the open cells ("Fr 20. Cooling Water North: 3 h"); changed -
    every cell that differs ("Di 10. Plant Alpha: gebucht 5,25 h → jetzt 4,25 h"); at
    most six lines, then "… und 3 weitere".
  - **When it gets tight** (`week/useFit.ts` measures after every render and on every
    size change and sets `data-fit`; only as far as needed): line - 1. the word becomes
    its icon (word in the tooltip), 2. "this week" drops (the accent border still marks
    the week); a line is too full when the split bar / band gets narrower than 40 px or
    something sticks out. Header - 1. the addition after "·" drops, 2. the word becomes
    the icon, 3. "this week" drops. "zu viel" and "2 Tage Urlaub" are never shortened.
    **With the day panel open** (week list below 720 px) the line shows only the icon,
    right after the range; the bar cell stays as it was without the label.
  - **Cells (2A):** no mark while a cell matches its week's word. An **amber dot** when
    it was booked and its hours differ now (tooltip "Gebucht 5,25 h, jetzt 4,25 h");
    an **empty ring** when it has hours that were never booked although its week has
    booked hours (tooltip "Noch nicht in SAP gebucht"; in a week without bookings there
    are no rings). A booked cell's tooltip keeps "Gebucht 4 h · Beleg 123456789"
    (`week/cellBooking.tsx`, `cellBookingMark`). A day of the neighbouring month uses
    its own segment's state.
  - **Changing a booked week (3A):** while the focus is in an hour cell of a booked or
    partly booked week, the header's label says more in the same place, on a soft green
    tint: "In SAP gebucht **· was du änderst, buchst du in SAP um**" (the tint's padding
    is always there, so nothing moves; no confirm; when the header is too full the
    addition is the first thing to drop, the tint stays). After a change it turns amber,
    the cell gets its amber dot, and a short toast says "Gebuchte Stunden geändert:
    Plant Alpha, Mo 2. – 4 → 3,5 h" with **Rückgängig**. Not on every change
    (`isFirstBookedEdit`): only when a booked cell first moves away from its booked
    hours, and not at all while the week already says "Geändert" - typing on in the
    same cell or changing more cells of an amber week stays quiet. Undo brings it back.
- **Which weeks start expanded** when a month is first opened in a session: the week
  containing today if it is in this month, otherwise the earliest week with worked
  hours that is not fully booked. Expanded weeks are remembered for the session.
- **Expanded week**
  - Header line: "Week 40", the real range of this month's part (click collapses);
    "this week"; the over badge when the
    segment is over-assigned; the booked state ("In SAP gebucht", see "Booked in SAP");
    and a menu (*Clear all allocations of this week* - asks first, naming the range:
    "Clear all project hours of Week 40 (1 – 2 Oct)?"; in a split week it adds "Hours
    on days in September stay - they count there." It clears this month's days and the
    segment's week-level hours only; *Book this week* -
    opens Booking on that ISO week:
    `goTo('booking', { date: segment start, periodKind: 'week' })`). There is no
    "Like last week" any more (removed 2026-11-14: the owner never books like that).
  - Columns: project label | one per day of the week (a split week: the other month's
    days too) | **Whole week** | **Total**.
  - **A calm table, no boxes:** thin hairlines between the day columns and between
    the rows, like a spreadsheet; an hour cell has no frame at rest (hover shows the
    field border, focus the focus ring). Read-only numbers end exactly where the text
    of an hour cell ends, so all numbers of a column line up.
  - **White means "type here":** the cells the user types into - the project rows
    across the days and the **Whole week** column - keep the plain surface (white in
    the light theme) and form one bounded block. Everything display-only sits on the
    read-only tint `--color-surface-readonly` (a step darker than the surface in both
    themes): the header rows with the day figures (like a table header), the
    **Total** column and the rest row. Days of the neighbouring month keep their
    cells editable but carry fine diagonal lines (see "Split weeks"). Whole week is
    never tinted; a clear divider (input
    border colour) separates it from Total, which holds sums only. Today and weekend /
    holiday columns keep their column tints across all rows, as before the redesign;
    a **whole day off** tints its column the same way in its kind's colour (below).

```
                    Mon 19   Tue 20   Wed 21   Thu 22   Fri 23   Whole week | Total
          Worked     8.3      9.2      8.3      8.3      5.4                |  39.5
        Overtime    -0.2     +0.7     -0.2     -0.2     +0.9                |  +1.0
     On projects    ▬▬ 100%  ▬▬  92%  ▬▬  91%  ▬▬  91%  ▬▬ 100%             |   96%
                    Home office                                             |
* Plant Alpha       [  6 ]   [5.2 ]   [    ]   [    ]   [    ]   [  12 ]    |  23.2
* Offer Omega       [    ]   [  4 ]   [    ]   [    ]   [    ]   [   8 ]    |    12
Rest, stays on c...  2.3      0        0.75     0.76     0.49        4.3    |   4.3
[+ Add project]
```

  - **Header rows** (one grid row with five line tracks shared by every cell through
    CSS subgrid, so a label and the numbers of its line sit on one baseline): the
    weekday and date, with "Whole week" (tooltip "Hours for the week without a specific
    day") and "Total" as column names; **Worked** - the day's worked hours as the one
    prominent number, and in the Total column the segment's worked hours (large);
    **Overtime** of each day and of the segment (Total column); **On projects** - a
    mini split bar per day with the day's own share on projects to its right ("92 %":
    the day's project hours / its worked hours, rounded and formatted like the week's
    share, same quiet muted style; nothing on a day without worked hours; over 100 %
    shows the real value, as plain as the week's, the rest row carries the over badge;
    week-level hours are not in it - the bar does not show them either), and the
    segment's share (Total column); then the day badges. Layout of that line (round AA, `week/HeadBarLine.tsx` +
    `.module.css`, shared with the "Whole month" card's weeks): the bar is a **small,
    deliberate element** - at most **36 px** long, right before the number, so bar and
    number end where the numbers above end; in a wide column the room grows on the
    left and the bar never stretches across the column. 6 px gap between bar and
    number, at least 6 px (plus the cell's padding) to the column's left edge. The
    number's box is always as wide as "100 %" in the current language (an invisible
    copy in the same grid cell, also on a day without a share), so the bars of all
    days start and end alike. The bar sits in a box that is a size container
    (`head-bar`); when that box is narrower than **16 px** the bar is hidden and only
    the percentage stays. (The query is on that inner box, not on the day cell: the
    cell is a subgrid, and containment would switch the subgrid off.) Measured, demo
    data (bar length / room to the left edge): 1920 px window 36 / 75 px, 1440 px
    36 / 20 px, 1280 px 18 / 14 px (weekends shown: hidden), 1024 px 23 / 14 px
    (weekends shown or the day panel open: hidden). The whole day cell stays one button (click opens the day panel). The week's figures in Total share the lines and baselines of the day
    values (the Total header cell is a subgrid like the days; it must not be a size
    container - containment switches the subgrid off). A **whole-day absence** shows
    its name ("Vacation", "Sick", "Flextime off") where the hours would be, like a
    holiday name, and no badge for it. On a working day (vacation, sick, flextime off,
    short-time work, other absence - not a whole day of training, which keeps its
    hours) its **whole column is tinted** in the kind's colour across all rows and the
    name is in the kind's text colour (`logic/kindTones.ts` `wholeDayOffKind`,
    `.kindDay` in `week/WeekGrid.module.css`). On a weekend or public holiday the
    column keeps the holiday grey (no account pays such a day; a holiday shows its
    name and the kind's badge). Today's tint wins over the kind's tint; the
    neighbouring month's fine lines lie on top of it; a **part-day absence** keeps the day's hours
    and shows its badge ("Vacation" under "3.75"). A whole-day absence day without
    hours shows no rest figure. The row labels "Worked", "Overtime", "On projects" stand in the label
    column, **right-aligned** next to the numbers they describe. Today is tinted. A
    warning triangle only for broken clock times (open interval, overlap, end before
    start). At most **one small quiet rule mark** per day (`logic/dayMark.ts`, muted,
    never amber or red): a **cup** when only the break rule deducted time, a **clock**
    when time outside the frame was not credited ("0.42 h outside the frame time not
    credited") and/or the core time was not covered ("Core time not covered:
    13:30-13:52"). Its tooltip has one line per item, so a day with several stays calm.
    A day that keeps **SAP's value where SAP credited differently** from the rules
    (`docs/features/time-rules.md`, "Days with SAP's value") shows instead a small
    quiet **"SAP" mark** (`SapMark`: outlined, muted, tiny capitals - information, not
    a warning colour); it replaces the cup / clock that day, because SAP's value is what
    counts. Its tooltip: "Nach deinen Regeln 8,97 h", "Aus SAP-Zeitnachweis 8,72 h" and
    the reason ("SAP hat 30 min Pause abgezogen, die Regeln nur 15 min: −0,25 h";
    `logic/sapMark.ts`); the day tooltip names the reason too. In a column too narrow
    for the mark (1024 px with the day panel open) the mark is left out and the date
    stays (like the month of a split week's other day).
    A day with **time credited by hand** (`docs/features/time-rules.md`, "Credited by
    you") shows a quiet **pencil mark** (`ManualMark`, the same outlined pill as the
    SAP mark, no coloured background) instead of the cup / clock; its tooltip
    "Credited by you: + 25 min", then the rule lines, then "A SAP time statement for
    this day replaces your value." A day with SAP's value shows the SAP mark instead.
    It lays out like the clock (no extra room in narrow columns).
    A settled day (a taken-over worked value) shows no uncredited line. The core-time
    hint is information only: no issue, not counted anywhere, not in week or month
    figures. Hover on the day: clock times, what the rules did, worked
    vs target and the overtime. Click opens the day panel; a past or current working day
    without times shows a dash, and clicking it opens the day panel with a first
    interval line already added and its start focused. Right-click: **Office**, **Home
    office**, **Business trip** (switch the kind of all work intervals of
    the day, passive travel time and training included; Training is no longer offered), **Vacation**, **Sick**, **Flextime
    off** (each with the dot of its kind's colour), **Clear absence**, **Open details**
    (`week/dayMenu.ts`).
  - Project rows: one per project with hours this week, most hours first (the order
    stays put while the week is open, so rows do not jump while typing), then projects
    added with **Add project**. A project with **sub-positions** (`docs/features/projects.md`
    "Sub-positions") has one row per sub-position that has hours: label "Project ·
    Sub-position". Each row is a *target* (row id = `targetKey`:
    project id, or project id + "/" + sub-position id); every hour cell, note, fill
    and booked mark works per target. **Label** (owner's decisions 5A / 6A,
    2026-11-26; `week/RowLabel.tsx`, `logic/rowLabel.ts`): colour dot, the **name
    left** in the normal text colour, the **receiver right-aligned** at the end of the
    label column, all grey, so the numbers stand one below the other; the receiver is
    **never cut** - the name is cut first. A sub-position adds "· its name" (muted) only
    when the name says more than its number; one named only by its number (the SAP
    bookings import names new ones by their ending) shows the number once. In a narrow
    column (below 250 px) a sub-position's receiver shows only its ending (".3.00.07").
    A project without a name shows its receiver once, muted, in the name's place. The
    receiver is the **spelling of the week's month** (5a of the spelling history: a
    project with AG100123 until 03/2025 shows AG100123 in a March 2025 week, MAG100123
    later; `rowLabelParts(..., date)` with `codeInMonth`; the month card uses its
    month). At rest the row's ⋯ button takes no room; on hover the receiver moves left a little
    for it and for the ▾ of the name field. Tooltip: the full name, the full receiver,
    "Unterposition noch ohne Namen" for a number-only one, then "Projekt tauschen [F2]";
    row menu (`week/RowMenu.tsx`, the same menu as the rows of the "Whole month"
    card): *Change project...* (F2; see "Change the project of a row"), *Edit
    project* (opens the Projects screen with the project's edit dialog, e.g. to add a
    missing name - `goTo('projects', { projectId })`; disabled for a project that no
    longer exists; Back returns to the Timesheet as it was left: the month, its open
    weeks and the scroll position), *Fill the rest of every day*, *Fill the
    rest as week hours*, *Clear row* (days and week-level; the emptied row stays; when some of these hours
    are **booked in SAP** it asks first, like *Remove row*: "Zeile Plant Alpha in KW 46
    leeren?" - "Achtung: In dieser Zeile sind 8 h verbucht. Beim Leeren werden diese
    Stunden gelöscht. Davon sind 3 h schon in SAP gebucht. Danach zeigt die Woche
    „Nach dem Buchen geändert“ ..." with **Leeren** in the danger colour;
    `logic/rowClear.ts`, `state/rowClear.ts`; plain hours go without a question),
    then, set apart and in the danger colour with a trash icon, *Remove row* (see
    "Remove a row" below). They act on this month's
    days and the segment's week-level hours only: in a split week the other month's
    days are never filled or cleared by them (that month may already be booked, and
    the sums count only this month's part); a row that keeps hours there after *Clear
    row* simply stays. *Fill the rest of every day* adds what each day's rest cell
    shows before the fill (together at most the segment's rest). Hours on a shown day of the other month also give a project its
    row.
  - **Whole week** cell: the project's **week-level hours** - hours for the week segment
    as a whole, not tied to a day and never stored on the days (`setWeekAllocation`);
    in the rest row they *cover* what the days have open (see "Week-level hours").
    It is an ordinary hour cell with the same look and behaviour as a day cell: the
    focused empty cell shows "[R] Rest 4.3" (the segment's rest) - in a narrow column
    first the key cap, then the word "Rest" drop out, the amount always stays and
    nothing overlaps (`week/RestHint.tsx`); R /
    Space / double-click call `fillWeekRemaining`; it takes part in the keyboard grid;
    its booked marks follow the day cells' rules (amber dot, empty ring).
  - **Total** (read-only, muted text on the read-only tint): the project's day hours
    of the segment + its week-level hours (never the other month's days).
  - **Rest row** "Rest, stays on cost center" (plain read-only text on a muted row):
    each day shows what is **really still open** - its own rest (worked minus the
    day's project hours) less what the segment's week-level hours cover of it (see
    "Week-level hours"; 0 where fully covered) - in muted neutral text; under **Whole
    week** the segment's open rest (the sum of the shown day rests of this month's
    days; the same figure as Total when nothing is over-assigned); in Total the rest of
    the whole segment (week-level hours included). A day with more of its **own**
    project hours than worked shows the filled over badge (week-level hours never make
    a day "over"); Whole week shows it when the week-level hours exceed everything the
    days have open (by that excess); Total when the segment is over-assigned.
  - **Fill the rest** of a day cell (R / Space / double-click) adds min(the day's open
    rest as the rest row shows it, the rest of the segment the day belongs to), so it
    never pushes a segment over its worked hours (another day may be over-assigned).
    For a day of the neighbouring month that is the other month's segment (its own
    week-level hours count, this month's do not) - exactly what the same cell adds in
    its own month (`logic/splitWeek.ts`, `fillDayAmount`); the empty cell's "Rest" hint
    shows the same amount, so it always matches the rest row. When nothing can be
    added, a short quiet toast says why ("Already covered by Whole week" when the
    week-level hours cover the day's rest, "Nothing left to assign on this day", or
    "Nothing to fill - this week is already fully assigned" when the day has a rest
    but the week has none). Filling a day gives it own project hours, so the cover may
    then move to the other days (see "Week-level hours").
  - **Add project** below the rows: one quiet button that opens the project search.
    The list starts with **Recent** - the five projects or sub-positions used most
    recently up to the end of this week (most recent first, active only, not rows of
    the week yet; a sub-position shows as "Project · Sub-position" with its full
    receiver) - then all other projects grouped by category (category order, names
    A-Z). A project with sub-positions is a **heading** (name and receiver, not
    pickable) with its sub-positions indented below (name and ending); you always pick
    a sub-position, and sub-positions that are rows already are left out (the heading
    too when none is left). A project without sub-positions is picked as before. No
    "Pinned" group here. Typing filters across everything (a sub-position also by its
    name and full receiver) and **also finds archived projects** (marked "archived");
    picking one makes it active again (one undo step, owner's decision 2026-11-23).
    "Create project" stays; a new project with sub-positions adds a row for its first
    one. The new row is focused on today, else on the first day with free hours.
- **Remove a row** (round Z, owner's request; `state/rowRemove.ts`,
  `logic/rowRemove.ts`): the row menu's **Remove row** ("Zeile entfernen").
  - A row with **no hours** in this segment (no day of this month, no Whole week) -
    e.g. one added by mistake - **goes at once**; a toast "Zeile Plant Beta entfernt"
    offers **Rückgängig**, which shows it again at its place.
  - A row **with hours** asks first, in the danger style of the app's questions:
    "Zeile Plant Alpha aus KW 47 entfernen?" - "Achtung: In dieser Zeile sind 3 h
    verbucht. Beim Entfernen werden diese Stunden gelöscht." (**Entfernen** /
    **Abbrechen**, Cancel focused). When some of them are **booked in SAP** it adds
    "Davon sind 3 h schon in SAP gebucht. Danach zeigt die Woche „Nach dem Buchen
    geändert“ - dann buchst du in SAP um." Like *Clear row*, booking records are not
    touched: the week then shows "Changed after booking". Removing deletes the
    target's hours on this month's days and in Whole week (notes included) as **one
    undo step** ("Zeile entfernen"); the toast says "Zeile Plant Alpha entfernt · 3 h
    gelöscht" with **Rückgängig** (Ctrl+Z works too); the row comes back at its place.
  - **Split week:** the other month's days keep their hours (they count there). If
    the row has some there, the question says so ("Die Tage im September (28. – 30.
    Sep) behalten ihre Stunden - ... deshalb bleibt die Zeile für sie stehen.") and the
    row stays for them; a row with hours *only* there cannot be removed (the entry is
    disabled).
  - **Why a removed row stays away:** a row is shown while its target has hours
    (allocations of 0 are never stored) or while it is in the week's rows added by
    hand (`added` in `state/timesheetUi.ts`: Add project, *Clear row* and typing in
    Whole week put it there). Remove takes it out of that list (`hideRow`), so nothing
    brings it back by itself. The focus goes to the next row's name. Undo of an empty
    row's removal is only in the toast (nothing changed in the data, so Ctrl+Z has no
    step for it).
- **Change the project of a row** (owner's decisions 9A-11A, 2026-11-26; sketch
  `docs/design/kind-colours-and-insights/` part 3): the hours are right, only the
  project is wrong. **The name is itself the field:** calm at rest; on hover (and
  keyboard focus) it gets the field frame and a small ▾, tooltip "Projekt tauschen
  [F2]". A **click** on it, **Enter / F2** on it, **F2** in any hour cell of the row
  and the row menu's **Projekt tauschen... F2** open the same project search as Add
  project (Recent, categories, sub-positions under their project, a search also finds
  archived projects - picking one restores it). It says on top "**Projekt tauschen**
  · die Stunden bleiben, wie sie sind" and, under "Jetzt", the target chosen now (✓,
  not pickable); rows of the week are marked "schon in dieser Woche". Below the list
  a note says what the highlighted pick does: "Verschiebt 23,5 h: Mo – Do und Ganze
  Woche in KW 46. Notizen gehen mit." or, for a target with hours this week, "Legt
  die Stunden zu Offer Omega dazu: 23,5 h + 4,6 h = 28,1 h. Die Zeile Plant Alpha
  verschwindet." (`logic/rowSwapText.ts`). Escape closes it unchanged; the focus goes
  back to the name, or to the cell F2 was pressed in.
  - **What moves (10A):** this week row only - the row's hours on **this month's days**
    of the segment and its **Whole week** hours, cell by cell, with their notes
    (`swapRowTarget`, `@shared/projects` `swapInList`). In a split week the other
    month's days stay with the old project, like Clear row ("Die Tage im September
    (28. – 30. Sep) bleiben bei Plant Alpha - sie zählen dort."); the new row then
    goes right below the old one. A row without hours here just gets the new project.
  - **Target already has a row (11A):** both are merged - hours added per cell, both
    notes kept (the target's first, then the moved one on a new line; one when equal).
    A day pushed over its worked hours shows the normal over badge; nothing blocks.
  - **The row keeps its place** (a row that replaces another takes its place in the
    stable order, also on undo; when merged the target row stays where it is), flashes
    briefly, and a toast says "Plant Alpha → Plant Beta · 23,5 h verschoben" with
    **Rückgängig**; Ctrl+Z works too - one undo step ("Projekt einer Zeile tauschen").
    The focus goes to the new row's name (or the same cell of the new row).
  - **Booked in SAP:** only when moved cells are already booked, it asks once
    ("Schon gebuchte Stunden tauschen?" - "6 h von Plant Alpha in KW 46 sind schon in
    SAP gebucht. Nach dem Tausch zeigt die Woche „Nach dem Buchen geändert“ - dann
    buchst du in SAP um: Plant Alpha −6 h, Plant Beta +6 h.", **Trotzdem tauschen**).
    Booking records are not touched - the same as clearing the row and typing the
    hours in again: the old project's booked hours now count as changed after booking
    (amber mark on the week, "changed" in the month footer and Booking), the moved
    hours are not booked yet for the new project (Booking offers them; a merged cell
    shows its amber dot when it now differs from what was booked).
- **Split weeks** (owner's decision 2026-11-17): an expanded split week shows all its
  weekdays - weekend days under the usual rule (Weekends switch, or the day holds
  data). The days of the neighbouring month are **the same stored days** as in their
  own month and **fully editable**: hour cells, click / right-click on the day head,
  day panel, keyboard grid, fill the rest, badges, today tint, over badges, booked marks
  (amber dot, empty ring - by the state of their own month's segment). A change shows in both months. They are **set apart, calmly**:
  - fine diagonal lines over the whole column (`--color-other-month-hatch`, on top of
    the column's own tint - weekend, holiday, a whole day off, today, header) and muted
    text;
  - the month's short name in the day head ("Mo 28. Sep" / "Wed 30 Sep"; in a narrow
    column the weekday drops out first: "28. Sep");
  - the day's tooltip starts with "Belongs to September - counts there".
  They **do not count** in this card: Total, Whole week, the rest in Total, the header
  figures in Total and the collapsed line are this month's part only. The **Whole
  week head names its part** right below the name, smaller and quieter: "Ganze Woche"
  / "1. – 4. Okt" ("Whole week" / "1 – 4 Oct"; on the Worked line, which is empty in
  that column, so the head grows no taller; in a very narrow column the range breaks
  at a space, never mid-word). Unsplit weeks keep plain "Ganze Woche". The tooltips
  say it too: Total "Sum of 1 - 2 Oct - the other month's days count in their own
  month", Whole week "Hours for 1 - 2 Oct without a specific day" (dotted underline
  like Whole week). The rest row shows every day's open rest with the cover of the
  day's **own** part: a September day uses September's week-level hours, also in the
  October card, so a day shows the same rest in both months. The collapsed line is unchanged (this month's part and range).
  Bulk actions (row menu, week menu) leave the other month's days alone; only
  single-cell edits and a cell's own fill reach them.
  The earlier link to the other part ("28 - 30 Sep in September") was removed - the
  days are visible now.

### Month panel "October by project" (right; below the weeks in narrow windows)

272 px wide, up to 304 px on a wide screen (see Column widths below).

What the **calendar month** adds up to ("1 - 31 Oct: the period you book in SAP" -
the booking period, not a claim that it is booked) - the sum of
its week segments, week-level hours included (`combineSegments`); the calendar month
equals the days shown. On top, in this order:

1. **Target** - tooltip "Scheduled hours. Vacation, flextime off, sick leave, doctor's
   visits and public holidays are already deducted."
2. **Worked**
3. **Absence** - tooltip with the hours per kind (Vacation, Doctor's visit, Flextime
   off, Sick; Short-time work and Other only when present), each with the dot of its
   kind's colour.
4. **Overtime** - green plus / red minus.

Days with time data only, see the four figures above. Below them, only when the month
has any, one quiet clickable line **Uncredited time 0.84 h ›** (see below), right below
it, only when the month has days that keep SAP's value where it differs from the rules,
**Credited differently by SAP +0.15 h ›** ("Von SAP anders angerechnet"; sum of SAP -
rules; `SapDiffLink` from `@renderer/common`, built like the uncredited line). It opens the
list "Von SAP anders angerechnet · März 2019" (`SapDiffDialog`): one sentence what it is,
one row per day (date = open the day, clocked times, what SAP did differently in short
words, your rules, SAP, difference), the total, **Copy as text**, Close. Below it,
only when the month has days with time credited by hand, **Credited by you +0.66 h ›**
("Von dir angerechnet"; `ManualCreditLink`, built the same way; the sum of what the
credits add to Worked). Its list (`ManualCreditDialog`): one sentence (a SAP time
statement replaces such a value), one row per day (date = open the day, what was
credited - "25 min before 06:45", "10 min break" -, hours, **take back**), the total,
Close; "take back" shows a toast with Undo. And, only
when the payout setting takes hours off at the end of this month (Settings > Flextime
> Monthly payout), the line **Payout at month end −10 h** with a small text action
**Not paid out this month** below it (`month/MonthPayoutLine.tsx`). A click adds the
month to the months without payout (`setPayoutSkipped`, one undo step "No payout this
month"): the line then shows the struck −10 h and 0 h, the action reads **Paid out
after all** and undoes it. Tooltip on the label: the setting in words, or "Marked as
not paid out". German: "Auszahlung am Monatsende", "Diesen Monat nicht ausgezahlt",
"Doch ausgezahlt". Settings > Flextime lists the same months.

The uncredited-time line (`UncreditedLink` from
`@renderer/common`; muted text, dotted label, hover background; tooltip "Worked outside
the frame time 06:45-19:00, not credited. Click to see the days."). It opens the list
of days (`UncreditedDialog`): title "Uncredited time · November 2026", one sentence on
what it is (and that the break deduction is not part of it), one row per day (weekday
and date, clocked times, the uncredited piece(s), hours), the total, a note that days
with a taken-over value (SAP time statement, old Excel workbook) count as settled and that
"Credit" credits a day's time anyway, **Credit** per row (all of the day's uncredited time,
both edges; one undo step, toast "25 min credited on Mon 30 Nov · Undo"; a day whose cut
is credited stays in the list with "✎ credited 25 min · take back" and counts 0 in the
total), **Copy as text** (plain text in the UI
language for an e-mail to HR: a title line, "Mon, 2 Nov 2026: clocked 06:20-11:45,
12:15-16:10; uncredited 06:20-06:45 = 25 min" per day, "Total: 50 min (0.84 h)") and
Close. Each day's time is in minutes ("25 min", column "Duration"); the total is in
both notations, "50 min (0.84 h)" - brackets rather than "=", because the hours are
the sum of the days' rounded hours and can differ by a hundredth from the minutes. A
row (or its date button) opens that day: its week opens, the day is highlighted and
the day panel shows it. Then what will be booked in SAP:
projects by hours with a bar, **On projects**, **Rest, cost center**, **Assigned too
much** with the filled over badge (only when the month is over-assigned), **Share on
projects** with a plain neutral bar (no goal - the owner reads the share himself),
"121 h of 162.7 h booked" and **Book October** (opens Booking with the 1st of the
month; `month/MonthBookingFooter.tsx`). When weeks of the month were changed after
booking (the amber label of the week lines and headers), the footer names them in amber
("**KW 46** nach dem Buchen geändert - neu buchen"; owner's decision 4A, 2026-11-26) -
a click on a week opens it and brings it into view - and the "booked" sentence is left out whenever more is booked
than is now on projects. With no hours on projects and nothing booked, **Book
October** is disabled; its tooltip says "Nothing to book - no hours on projects in
this month". Labels and numbers of a line share one baseline. The panel can be
collapsed (remembered in `localStorage`). While the day panel is open, the month panel
moves below the weeks.

### Project colours

Split bars, row dots and the month panel use the project's colour: its own colour
when one was picked in the project dialog, otherwise its category's colour. The
same colour is used on every screen and never changes while hours are typed. The
rule is in `docs/DESIGN.md` ("Project colours").

### Keyboard

| Keys | Action |
| ---- | ------ |
| PageUp / PageDown | previous / next month (not while a text field has the focus) |
| type a number, Enter | commit and move one row down (Shift+Enter: up) |
| Tab / Shift+Tab | commit and move right / left; after the last day comes Whole week (wraps to the next row, then into the next expanded week) |
| Arrow Up / Down | move between rows (into the neighbouring expanded week, same weekday or Whole week) |
| Arrow Left / Right | move between days when the text is fully selected or the caret is at the edge |
| **R** or Space, double-click | add the rest to this cell (day cell: the day's open rest, as the rest row shows it; Whole week: the segment's rest) - an empty focused cell shows "Rest 0.8" and an `R` key cap; a short toast when there is nothing to add |
| Delete / Backspace | clear the cell when the value is fully selected |
| Escape | revert what was typed |
| right-click a cell | Fill the rest (R), Clear, Note... (no note on Whole week) |
| right-click a day header | Office, Home office, Business trip, Vacation, Sick, Flextime off, Clear absence, Open details |
| F2 (in a cell, on the row name or in the month card's Whole month field) | change the row's project (the project search; Escape closes it) |
| Ctrl+Z / Ctrl+Y | undo / redo (every change, also clearing a row or a vacation week, is one step) |

- Values are free decimals ("8", "8,5", "8.25", "7:30"); 0 or empty removes the allocation.
- Hours are shown without needless zeros ("6", "5.2", "8.37"); percentages are whole.
- Cells with a note have a small corner mark (tooltip shows the note). Booked cells
  have no mark while they match; an amber dot when the value changed since booking, an
  empty ring when a booked week has hours not booked yet (see "Booked in SAP").

### Week-level hours

Hours for the week as a whole live in the **Whole week** column. They are **stored**
only as week-level hours of the segment - nothing is ever written onto the days, so
"I don't know which day" stays true and SAP imports fit. But for the rest the **week
covers the days** (owner's decision 2026-11-26; display only, `@shared/stats`
`weekCover`):

1. Each day's own rest = worked - the day's own project hours.
2. The segment's week-level hours (all projects together) cover the days' positive
   rests: first the days **without any own project hours**, then - if hours are left -
   the other days' rests. Within each group in proportion to the rests (largest
   remainder in hundredths, none lost).
3. What is left per day is what the rest row, the "Rest" hint, fill the rest and the
   day panel show. Week-level hours beyond all open rests are the week's
   over-assignment (Whole week and Total show the over badge).

```
            Mo   Di   Mi   Do   Fr | Ganze Woche | Summe       (Mon-Fri 8 h each)
Projekt A    8                    |     32      |  40
Rest         0    0    0    0    0 |      0      |   0
                     with only 30 h in Ganze Woche:
Rest         0   0,5  0,5  0,5  0,5|      2      |   2
```

So "Monday exact, the rest of the week in Whole week" covers Tuesday to Friday and
leaves Monday on its own; a week booked only in Whole week shows rest 0 everywhere.
The month panel, Booking and Insights add up per segment / month and are unchanged.

### Whole month (below the weeks)

Owner's decisions 1b, 2a, 3a, 4a (2026-12-02; sketch
`docs/design/round-y/month-booking.html`, variant B). **The card is only a convenient
way to fill the weeks' Whole week - not a new kind of hours.** Hours live only on days
or in a segment's Whole week; the card stores nothing of its own and adds them up.
So rest, shares, the booked state, split weeks and SAP booking work as for any Whole
week hours.

- **Below the last week card**, always there, **collapsed like a week** (4a): one line
  built from the week line's grid and classes - "Whole month" and the month's range
  ("1. – 30. Nov") where a week has its title and range, the month's split bar by
  project (the over badge when some week is over-assigned), the month's **booked
  state** where a week shows its own ("✓ Gebucht", "◐ Teilweise gebucht", amber
  "Geändert" - all weeks together, `combinedBookingStatus` in
  `logic/weekBooking.ts`; weeks without project hours and bookings do not count),
  then worked, overtime and share. The number of projects is in the accessible name
  only (until round AA it stood where a week has its range). A click opens it; the
  open state is kept per month for the session (`state/monthCardUi.ts`).
- **Opened** (round AA: **the card looks exactly like a week card** - owner's rule,
  similar things look, read and work exactly the same; it is built from the week's
  components, so the two cannot drift apart): the header line like a week's -
  "Whole month" and the range (click closes), the over badge; below it one quiet
  sentence says how it works, and - when weeks are booked in SAP - which ones and
  where a new total goes ("KW 45 – 48 sind schon in SAP gebucht – verteilt auf KW
  49."; all booked: "November ist schon in SAP gebucht – eine neue Monatssumme fragt
  zuerst."). The grid (the week's `GridRow`, header row and cells):
  label | one **read-only column per week segment** (this month's part of a split
  week; the weeks share the room a week's days have, so with five weeks they are
  exactly as wide as days) | **Whole month** (the one white input column, exactly as
  wide as a week's Whole week, right below it) | **Total** (as wide as a week's
  Total, right below it).
  - Header rows: the week's header row (`DayHeaderRow.module.css`, five subgrid
    lines; labels "Worked", "Overtime", "On projects" right-aligned) with one
    **week head per week** built like a day head (`monthCard/MonthWeekHead.tsx` on
    the shared `week/HeadCell.tsx`): "KW 46" and its days ("9.–13."; the days only
    while they fit every week column - a container query on the title line, so all
    weeks show them or none), the week's worked hours bold and large like a day's (a
    week that is all off: its kind's name, like a day off), its overtime, the "On
    projects" line with the same small bar and share as a day (day and Whole week
    hours by project), and on the badge line the booked state ("✓ Gebucht") and "2
    Tage Urlaub". Tooltip: its range, "day hours and Whole week", and when booked "In
    SAP gebucht – eine neue Monatssumme lässt diese Woche aus." The whole cell is a
    button: it opens the week and scrolls to it. **Whole month** is headed like
    Whole week (name with dotted underline; tooltip: how typing a total works) and
    **Total** like a week's Total: "Summe", the month's worked hours (large),
    overtime and share (`InputColHead` / `TotalHead` in
    `week/WeekHeadFigures.tsx`).
  - One row per target (project or sub-position) with hours in the month, most first
    (kept in place while the card stays open), then rows added with **Add project**
    (the same picker as a week; the focus goes into the new row's Whole month field).
  - A row is built like a week row: the week cells, the month total in Whole month,
    and Total, which shows the month total again (read-only) - the month has no hours
    besides its weeks, so nothing else could stand there; the column keeps the card
    the same as a week card.
  - A week cell = the target's day hours on the segment's own days + its Whole week.
    A click on it opens that week and lights up the target's Whole week cell there.
  - **The row behaves like a week row** (round Z, owner's rule: two places with a
    similar function behave the same; `monthCard/MonthRowLabel.tsx`): the name is the
    "Change project" field (click, Enter / F2 on it, **F2 in the Whole month field**) and the
    row has the same ⋯ menu (`week/RowMenu.tsx`), each entry for the whole month:
    - *Change project...* moves the row's hours of **every week of the month** (days
      of this month and Whole week, notes along) to the picked target, one undo step
      (`swapRowTargetIn`). The search marks rows of the card "schon in diesem Monat";
      its note says "Verschiebt 4 h in KW 45, 47 und 48." or how it adds up ("Legt
      die Stunden zu ... dazu: 4 h + 14,1 h = 18,1 h. Die Zeile Meetings
      verschwindet."). Booked hours ask first ("4 h von Meetings in KW 45, 47 und 48
      sind schon in SAP gebucht. Nach dem Tausch zeigen diese Wochen ..."). The row
      keeps its place, flashes, toast with Undo, the focus on the new row's name.
    - *Edit project* as in a week.
    - *Fill the rest as week hours*: the open rest of the weeks not booked in SAP into
      their Whole week - the same as typing that month total (same spread, flash and
      toast; only booked weeks have rest: it asks first; nothing left: a short toast
      "In diesem Monat ist nichts mehr zuzuweisen").
    - *Clear row*: the target's hours of the whole month (days of this month and
      Whole week of every week), one undo step; the emptied row stays - as in a week,
      it asks first when some of the hours are booked in SAP ("Zeile Meetings im
      November leeren?" ... "Danach zeigen diese Wochen „Nach dem Buchen geändert“").
    - *Remove row*: as in a week, for the month: an empty row goes at once, a row with
      hours asks "Zeile Meetings aus dem November entfernen?" with the same warning
      ("Danach zeigen diese Wochen „Nach dem Buchen geändert“" when booked); it also
      leaves the expanded weeks' rows added by hand. Undo (toast or Ctrl+Z) brings it
      back at its place, in the card and in open weeks.
    - *Fill the rest of every day* is **not** offered: the card works only through
      Whole week (1b), and filling the days of a whole month would also write into
      weeks already booked in SAP, which the card otherwise leaves alone (3a).
  - Rest row (the week's rest row): per week its rest, or the **over badge** when the
    week has more on projects than worked (each week must add up on its own - another
    week's rest does not make up for it); under Whole month what a new total could
    still spread without any week going over (the weeks' free rest added up - where a
    week shows the open rest Whole week could take); in Total the month's rest, or the
    over badge.
- **Typing a month total** (Enter, Tab or leaving the field) spreads the **difference**
  into the weeks' Whole week (`@shared/stats` `planMonthSpread`, largest remainder in
  hundredths - the parts add up exactly):
  - **More:** in proportion to each week's **free rest** (worked - everything on
    projects) (2a), so no week gets "over" while the total fits the month's rest.
    Example (sketch): rests 4,40 / 7,20 / 3,85 / 10,10 / 6,45, 24 h ->
    3,30 / 5,40 / 2,89 / 7,57 / 4,84, 8 h rest left. Beyond the rest every week is
    filled and the excess goes by worked hours (target hours, then days, when nothing
    was worked yet); the weeks then show "over" as usual.
  - **Less:** only out of Whole week, in proportion to what each week has there
    (24 -> 20: 3,30 -> 2,75 ...). Day hours are never touched. When Whole week does not
    hold enough, the field refuses the total with the reason ("Nicht gespeichert. Nur
    3,5 h stehen in „Ganze Woche“ – die übrigen 1,5 h stehen an Tagen. Ändere sie dort.").
  - **Weeks booked in SAP** (any booked hours; booking state not "none") get nothing
    and lose nothing (3a). When only booked weeks could take it (every week booked,
    or the open ones have neither rest nor work; lowering that needs booked weeks'
    Whole week) the app asks first ("Trotzdem verteilen" / "Trotzdem ändern"); after a
    yes they take part (lowering: the open weeks first) and then show "Changed after
    booking" as usual.
  - **While typing**, before Enter, a line below the card says where the hours go
    ("3,5 h nach dem offenen Rest der Wochen → KW 49 3,50 · danach bleiben 46,51 h
    Rest. Enter verteilt, Escape bricht ab.").
  - **Afterwards:** one undo step ("Monatsstunden auf die Wochen verteilen"); a toast
    "24 h Angebot Pumpenstation auf 5 Wochen verteilt (Ganze Woche)" with **Undo**; the
    changed Whole week cells flash briefly in the card and in expanded weeks.
- Changing a spread number in a week later is normal week editing; the card just
  shows the new sums. "Copy for SAP" and the Booking screen need nothing new: the
  hours are ordinary Whole week hours (a week booked alone contains its part).

### Day panel (right side, non-modal)

Stays open while other days are clicked; previous / next day buttons (weekends are
skipped while hidden). The subtitle shows the week, a holiday name and the day's
badges. From top to bottom:

1. **What was this day?** - one segmented control **Worked | Vacation | Sick |
   Flextime off | More ▾** ("Other absence" is added only while old data has it). Its
   track is exactly as wide as its options. **More ▾** opens a small menu with the
   rare whole day **Short-time work** (and **Training, whole day** only while the day
   has one; it is no longer chosen newly); when one is chosen
   the segment shows its name ("Kurzarbeit ▾", the menu marks it with a tick). The chosen
   absence wears its kind's colour, the same as the day's column in the week (Vacation
   green, Sick rosé, Flextime off violet, Short-time work olive, Other absence grey);
   Worked and Training stay white. With
   "More" the segments sit a little closer, so all five fit the 380 px panel in
   German; a longer chosen name would end in "…" (the line below names it in full).
2. The content for the answer (below).
3. **Result** - a small calculation (`logic/dayResult.ts`, `panel/ResultLine.tsx`):

   ```
   Clocked                11 h 10 min
   Outside frame time        − 13 min
   Break                     − 30 min
   ──────────────────────────────────
   Worked                    10.45 h
                     credited by the rules
   Target                   − 8.00 h
                     after 0.50 h absence
   ──────────────────────────────────
   Overtime                  +2.45 h
   ```

   Stamped time and its deductions are durations in hours and minutes ("11 h 10 min",
   "− 13 min"); the sums are decimal hours. A line with nothing deducted (no cut, no
   break deduction) is left out; the rule sentences below say why ("Break of 35 min -
   nothing deducted"). A doctor's visit is one more deduction ("Doctor's visit − 1 h")
   because it is not worked time. The stamping lines are left out on a day without
   clock times of work (a whole-day absence, or a day whose times are all vacation /
   sick intervals - those are credited absence, not stamped work: they reduce the
   target, "after 4.25 h absence"); such a day starts with "Worked 0.00 h". A sum line
   has a rule above it and bold text. "Target" is subtracted ("− 8.00 h"; "0.00 h"
   without a minus when there is none) and names the absences already taken off it.
   Below: "Flextime balance change" where it differs from the overtime, the plain
   sentences on what the rules did, then **Assigned to projects**, when the
   week-level hours of the day's week part cover some of its rest **Covered by Whole
   week 4.00 h** ("Über Ganze Woche abgedeckt"), and **Rest, stays on cost center**
   (or the over badge) - the same open rest as the day's cell in the rest row. A day with a **taken-over worked value**
   (`workedOverrideHc`) shows, after the deductions, "Credited by the rules
   10.45 h" as a sum and then the value named by where it came from
   (`workedOverrideSource`): "Taken from the SAP time statement 5.00 h" ("Aus
   SAP-Zeitnachweis übernommen"), "Taken from the old Excel workbook" ("Aus der alten
   Excel-Datei übernommen"), or, for values stored before the source was kept,
   "Taken-over value" ("Übernommener Wert"); with a quiet
   **reset** (back to the rule result, undoable). A value from the SAP time statement
   that differs from the rules (`panel/TakenLine.tsx`) reads "Nach deinen Regeln
   11,53 h", then "[SAP] Aus SAP-Zeitnachweis übernommen 11,93 h" with the reason
   directly below ("SAP hat nach 19:00 nicht gestrichen: +0,40 h · zurücksetzen");
   values from the old Excel workbook keep the plain look; "Worked" then has no "credited by
   the rules" remark. There is no field to type such a value any more (removed
   2026-11-14; the SAP time statement check sets it); the value stays in the data and
   in every calculation. The clock-like notation "8:22" is not used for a duration
   anywhere on the Timesheet (day tooltip: "Clocked 9 h 18 min, break deducted 30
   min, credited 8.80 h").

   **Credit anyway** (`panel/RuleNoteList.tsx`): a rule note about time a rule took
   (before the frame start, after the frame end, the break deduction) has two quiet
   links on the right: **Credit anyway** ("Trotzdem anrechnen", all of it, one click)
   and **Other value…** ("Anderer Wert…": a small popover, `CreditValuePopover.tsx`,
   with the minutes, "of 25 min", 0 to what the rule took; Enter or "Credit"
   applies, 0 takes it back). Once credited the result keeps the rule's deduction and
   adds the line **Credited by you + 25 min** (pencil mark) under it; Worked's remark
   reads "credited by you · by your rules 8.92 h"; the note reads "25 min before 06:45
   - credited by you" (or "10 of 25 min before 06:45 - credited by you", "Break
   deduction of 30 min credited by you - nothing deducted") with **Other value…** and
   **take back**. Every click is one undo step ("Credit time anyway" / "Take back time
   credited by you"). Not offered on a day with a taken-over value.
4. **Note**, and **Clear day** in the footer (asks first; project hours are kept).

**Worked:** the clock-time lines (start, end, kind - Office / Home office / Business
trip, then Flextime off / Vacation / Doctor's visit / Sick (Training only as the
current value of old data) -, note, remove; *Add interval*; Enter in the last end field adds
the next line; broken clock times - no end
yet, overlap, end before start - are warnings: amber text and an amber end field).
Below them:

- A **part-day absence** as one line, "Vacation [4.25] h  x": the hours are an hour
  field (same input rules as other hour fields; empty or 0 removes it), x removes it.
  Old part-day *flextime* or *other* absences are shown and removable the same way but
  are no longer offered: missing hours come off the flextime account by themselves.
- The **missing-hours note** (quiet and neutral, never a warning colour): "4.25 h are
  missing on the target." with **Enter as vacation** and **Enter as sick**, and below
  "Without an entry they come off the flextime account." It appears when all of this
  holds (`missingHoursHc` in `logic/dayChoice.ts`): the day is not a whole-day
  absence; it has clock times and every interval has an end that is not before its
  start; it is today or in the past; and Worked + absences (part-day absence, doctor's
  visits, flextime intervals) stay below the day's target. The amount is target -
  Worked - absences (= the negative overtime). A button stores a part-day absence of
  that kind with exactly the missing hours (a number of hours, not clock times: the
  shortcut does not invent times; "12:00-16:15 Vacation" is entered as a clock-time
  line instead). Vacation / sick intervals count as absences here, so the note only
  offers what is still missing and a day never counts the same hours twice. One day
  holds one absence: with a
  part-day vacation (or sick leave) already there only that kind is offered and the
  missing hours are added to it; with an old part-day flextime / other absence no
  button is offered. While the absence covers the gap the note is gone; otherwise it
  shows the remainder.

**Vacation / Sick / Flextime off / Training / Short-time work (whole day):**

- On a day **without clock times, project hours and worked hours taken over** one
  click sets it. The content
  says what it means in one line: "Whole day vacation · 8.50 h from the vacation
  account" (Flextime off: "... from the flextime account"; Sick: no account; a day
  without target: "there is no target on this day"). No clock-time fields.
  Short-time work: "Whole day short-time work · 4.50 h from the flextime account" and
  below, quieter, "Counts like flextime off: the target stays, the flextime balance
  drops by the day's target." Training: "Whole day training · 8.50 h count as worked"
  and "The target counts as worked. The hours stay on the cost center until you
  assign them to a project." The result then starts with the line "Training, whole
  day 8.50 h".
- **A whole day of training keeps project hours**: they fit worked hours. Only
  clock times make it ask first (the notice then names only the times), "several
  days" skips only days with clock times, and confirming keeps the project hours
  (`hasWorkEntries(entry, 'training')`, `setWholeDayAbsence`).
- **Several days** sits directly below, always visible: "from Mon, 9 Nov until
  [date]" (preset to the same day; then "For several days, choose a later day." and
  the button is disabled), a preview "5 working days · 38.50 h from the vacation
  account · then 105.00 h left" (short-time work: "... from the flextime account",
  training: "... count as worked"; the balance only for vacation: what is left in the
  **vacation year** the days belong to (it starts 1 September for the owner), after
  this range; a range across the start of the vacation year names both: "then 20.00 h
  left in 1 Sep 2025 - 31 Aug 2026 · then 180.50 h left in 1 Sep 2026 - 31 Aug 2027"
  (`plan.vacationYears`), "1 of them already has another absence - it is replaced",
  "Skipped, times are entered there: Tue 10 Nov, Wed 11 Nov", and a button **Enter
  vacation** (Enter sick days / Enter flextime off). Weekends and public holidays are
  left out; working days with clock times, worked hours taken over (old workbook,
  time statement) or project hours are **skipped** (nothing is deleted there); a day with another absence (another kind or a part-day one) gets
  the new one. One undo step ("Set absence for several days"); the toast says
  "Vacation: 4 days entered. 1 day skipped, times are entered there: Wed 18 Nov" and
  offers Undo. An end before the open day or a range over 42 calendar days is refused
  with a plain message ("Choose Mon 16 Nov or a later day.", "At most 42 days at once
  - choose Sun 27 Dec or earlier."). One rule for preview and action:
  `planAbsenceRange` (`@shared/rules`).
- On a day **with clock times, project hours or worked hours taken over** it never
  switches silently, and there is no dialog: the chosen absence is selected and a short notice appears right
  below the choice (`panel/SwitchNotice.tsx`; the clock-time lines stay visible
  below it): one sentence, "Whole day Vacation: the times 07:12-16:15 and 4.00 h on
  projects will be deleted." (German "Ganzer Tag Urlaub: Die Zeiten ... werden
  gelöscht."), two compact buttons **Delete times** (danger; "Delete project hours"
  when there are no times; "Delete hours taken over" for a day that only has a
  taken-over value: "Whole day Vacation: the 8.50 h worked that were taken over will
  be deleted.") and **Cancel**, and one quiet line pointing to the
  alternative for part of a day: "Only part of the day? Choose Vacation as the kind of
  a time line." (not for short-time work: it has no interval kind). The focus moves to Cancel; Escape cancels (the panel stays open);
  afterwards the focus is back on the day's choice. Confirming removes the clock
  times, the day's project hours and a taken-over worked value and sets
  the absence - one undo step that restores everything (`setWholeDayAbsence`). The
  waiting choice is session UI state (`pendingAbsence` in `state/timesheetUi.ts`);
  showing another day drops it. The day's right-click menu (Vacation / Sick /
  Flextime off) opens the day panel on that day with the same notice.
- **Old data** with a whole-day absence AND clock times or project hours loses
  nothing: the absence is selected, the clock-time lines stay visible, and a quiet
  note explains it ("Times (...) and 3.00 h on projects are entered on this day. A
  whole day of vacation has no working time. The worked hours count as overtime on
  top of it.") with a compact danger button "Delete times and project hours" that
  deletes them at once (the note already names them; one undo step). Nothing is ever
  deleted on load.
- **Worked** again removes the whole-day absence (one click, undoable).

**Where the panel sits:** below the top bar (the Flextime and Vacation chips stay
visible while editing), 420 px wide on large windows and 380 px up to about 1300 px
(`PANEL_WIDTH` in `panel/DayPanel.tsx`). The whole screen - year strip, weeks, month
panel - moves out of its way, the month panel goes below the weeks. On a wide window
the panel first covers the room beside the content frame, so the screen gives up only
the rest and keeps its left edge. With weekends off
on a 1280 x 800 window all grid columns stay visible beside it. Where they cannot (a
1024 px window, or weekends on), the week list scrolls sideways (all cards together): the
row labels stay in place and the day open in the panel is scrolled into view.

The plain-words notes (`logic/ruleNotes.ts`) use the info tone when the rule cost
credited time (worth noticing) and a quiet tone otherwise:

| Situation | Text |
| --------- | ---- |
| no break clocked, time deducted | "No break clocked - 30 min deducted automatically" |
| gaps only outside the break window | "No break between 11:30 and 13:30 - 30 min deducted automatically" |
| break too short | "Break of 22 min was too short - 8 min deducted (minimum 30 min)" |
| only partly deducted (day just over 6 h) | "... 10 min deducted automatically (only the time over 6 h)" |
| break long enough | "Break of 35 min - nothing deducted" (quiet) |
| no break rule that weekday | "No break rule on Fridays" (quiet) |
| day too short for the rule | "Under 6 h - no break deducted" (quiet) |
| work outside the frame time | "Uncredited time: 15 min before 06:45", "Uncredited time: 13 min after 19:00" (from the day's `frameCutPieces`, the same pieces the month list shows) |
| ... credited by hand | "25 min before 06:45 - credited by you", "10 of 25 min after 19:00 - credited by you", "Break deduction of 30 min credited by you - nothing deducted", "10 min of the 30 min break deduction credited by you" (pencil mark; "Other value…" · "take back") |
| ... and a taken-over worked value | "Settled: the value was taken from the SAP time statement - not counted as uncredited time" (or "... from the old Excel workbook", or "... was taken over" when the source is unknown; quiet). A value from the SAP time statement that differs from the rules shows only this line, not the uncredited-time line - the reason under SAP's value says what SAP cut |
| core time not covered | "Core time not covered: 13:30-13:52" (quiet, last) |

## How it is built

```
TimesheetView.tsx            selected month (local state), year strip, banner, weeks, panels
├ TimesheetTopBar.tsx        Weekends switch (and BackLink.tsx) in the top-bar slot
├ month/
│  ├ YearStrip.tsx, useYearMarks.ts   year arrows, Today, 12 months with marks + tooltips (current month in accent colour)
│  ├ MonthHeader.tsx         "October 2026  Weeks 40 - 44", Expand all / Collapse all toggle
│  ├ useMonthModel.ts        week segments of the month, month summary (combineSegments), colours, week states
│  ├ MonthPanel.tsx, MonthProjectList.tsx   "October by project"
│  ├ MonthBookingFooter.tsx  "121 h of 162.7 h booked" / "KW 46 changed after booking" (opens it), Book October
│  ├ MonthTimeBlock.tsx      Target / Worked / Absence / Overtime at the top of the panel (+ the Uncredited time line)
│  └ MonthPayoutLine.tsx     the month's flextime payout and its "not paid out this month" switch
├ monthCard/                 "Whole month" card below the weeks (stores nothing; spreads into Whole week)
│  ├ MonthCard.tsx           collapsed MonthLine or MonthCardHeader + MonthGrid
│  ├ useMonthCardModel.ts    rows per target and week (monthTargetHours), added rows, what the spread needs per week
│  ├ MonthLine.tsx, MonthCardHeader.tsx   collapsed line (like a week line, with the month's booked state); header like a week's, with the booked-weeks note
│  ├ MonthGrid.tsx           the week grid's columns (weeks | Whole month | Total), header row, project rows (stable order), rest row, Add project, the typing preview
│  ├ MonthHeadRow.tsx        the week's header row: captions, one MonthWeekHead per week, Whole month and Total heads
│  ├ MonthWeekHead.tsx       one week built like a day head ("KW 46 9.–13.", worked, overtime, bar + share, "✓ Gebucht"); click opens the week
│  ├ MonthRestRow.tsx, MonthWeekCell.tsx (a week's hours; click opens the week)
│  ├ MonthCardRow.tsx        one target on the week's GridRow: week cells, the month total field (preview, refusal, F2, fill as week hours), Total
│  ├ MonthRowLabel.tsx       the row's name as "Change project" field for the month + the shared row menu
│  └ MonthCard.module.css
├ week/
│  ├ WeekSection.tsx         memoised; one card per week: collapsed WeekLine or WeekHeader + WeekGrid
│  ├ useWeekModel.ts         narrow store subscription (own 7 days, week-level rows of both parts of a split week); segment summary, rest caps per day, each shown day's open rest after its part's week cover
│  ├ WeekLine.tsx, WeekHeader.tsx ("this week"), WeekFigures.tsx (numbers of a collapsed line, names in tooltips), WeekLine.module.css
│  ├ BookingState.tsx (+ .module.css), BookingStateTip.tsx (+ .module.css)   the week's booked state ("✓ Gebucht", "◐ Teilweise gebucht", amber "Geändert"; header form, "speaking", tooltip)
│  ├ useFit.ts               shortens the line / header step by step when too full (data-fit)
│  ├ cellBooking.tsx         a cell's booked mark (amber dot, empty ring), its tooltip text, the toast after changing booked hours
│  ├ OvertimeValue.tsx       signed overtime, green plus / red minus (also month panel, day panel)
│  ├ OverBadge.tsx           filled danger badge "0.5 over" (more assigned than worked)
│  ├ DayKindBadges.tsx       quiet badges "Home office", "Vacation", ... (also day panel); KindBadge ("2 days vacation")
│  ├ KindFit.tsx (+ .module.css), kindIcons.ts   a kind's name or, in a narrow column, its icon (+ count)
│  ├ kindTone.ts (+ .module.css)  a kind's colours as local variables (--kind-bg / -border / -fg / -dot), dot class
│  ├ WeekMenu.tsx             week menu: clear all allocations, book this week
│  ├ WeekGrid.tsx            rows, stable row order, keyboard layout registration (days + Whole week)
│  ├ GridRow.tsx, columnClasses.ts, WeekGrid.module.css
│  ├ DayHeaderRow.tsx        header rows (subgrid lines: weekday, Worked, Overtime, On projects, badges)
│  ├ DayHeadCell.tsx (+ .module.css), dayMenu.ts   one day of the header rows (other month: "28. Sep", tooltip); its right-click menu
│  ├ HeadCell.tsx            the frame of a column head (one button, tooltip lines): a day, or a week of the month card
│  ├ HeadBarLine.tsx (+ .module.css)   the "On projects" line of a column head: small bar (max 36 px) + share
│  ├ DayMark.tsx             the one quiet mark of a day head (cup, clock, SAP, pencil) with its tooltip
│  ├ WeekHeadFigures.tsx     InputColHead (Whole week / Whole month: name) and TotalHead (name + figures; split week: tooltips naming this month's part)
│  ├ RowLabel.tsx            the row's label: name left, receiver right (never cut)
│  ├ RowTitle.tsx            the tooltip of a row's name (week and month card)
│  ├ RowMenu.tsx             the ⋯ row menu of week rows and month card rows (change, edit, fills, clear, remove)
│  ├ RowProjectSwap.tsx      the row's name as a field: "Change project" search (Now, notes, what moves; week or month)
│  ├ ProjectRow.tsx, HoursCell.tsx (day cell or Whole week cell; no frame at rest), RestHint.tsx ("[R] Rest 4.3"), CellNotePopover.tsx, RestRow.tsx (open rest per day, Whole week, Total)
│  └ AddProjectButton.tsx    "Add project": picker with Recent (5), then all projects
├ panel/                     day panel: DayPanel; DayChoiceSection ("What was this day?"), DayTimesSection,
│                            PartDayAbsence (part-day line, missing-hours note), WholeDayAbsence (meaning,
│                            old-data conflict), AbsenceRange (several days), SwitchNotice (the notice
│                            "... will be deleted" before a whole-day absence); DayResultSection +
│                            TakenLine (a taken-over value; SAP's with mark and reason) +
│                            ResultLine (the calculation) + RuleNoteList (the rule notes with
│                            "Credit anyway" / "Other value…" / "take back") + CreditValuePopover;
│                            DayNoteSection
├ state/
│  ├ timesheetUi.ts          Zustand UI store: expanded weeks per month, added rows, panel day, flash
│  ├ weekEdits.ts            week-level hours; fill every day, clear row, clear week (this month's days only)
│  ├ rowSwap.ts              "Change project" (week row and month card row): booked question, data change, toast with Undo, focus
│  ├ rowRemove.ts            "Remove row" (week and month): question, delete as one undo step, out of the added rows, toast with Undo
│  ├ rowClear.ts             "Clear row" (week and month): asks first for booked hours, then clears (one undo step)
│  ├ monthSpread.ts          "Whole month": plan, question for booked weeks, one undo step, flash, toast with Undo
│  ├ monthCardUi.ts          "Whole month": open per month, added rows (and where a removed one comes back), the row flash after "Change project", flashing Whole week cells
│  ├ dayChoice.ts            answers "What was this day?" (on a day with times: the waiting choice, confirm / cancel)
│  ├ useMonthKeys.ts         PageUp / PageDown
│  ├ gridFocus.ts            registry of week layouts + focus movement between cells
│  └ TimesheetMenuProvider.tsx  one shared right-click menu
└ logic/                     pure functions with tests
   ├ expandedWeeks.ts        which weeks start expanded
   ├ weekRows.ts             row ids, stable order (a row that replaces another takes its place; a removed row comes back at its place), "Recent" ids of the Add project picker
   ├ rowSwapText.ts          "Change project": what a pick moves, the booked question, the toast
   ├ monthRowSwapText.ts     "Change project" of a month card row: what moves ("KW 45 – 48"), the booked question
   ├ rowRemove.ts            "Remove row": empty / ask / not possible, added-rows list helpers, the question and toast (+ test)
   ├ rowClear.ts             "Clear row": ask only for booked hours, the question (+ test)
   ├ weekSummary.ts          segment summary + an off week (kinds "Vacation, Holiday", most frequent kind, days), whole vacation days, project hours of a day / week-level row
   ├ ruleNotes.ts            break, uncredited-time and core-time sentences ("No break clocked - ...")
   ├ dayMark.ts              the one quiet mark of a day head: cup (break only), clock or pencil (credited by you), tooltip lines
   ├ sapMark.ts              tooltip of the "SAP" mark (rules, SAP, reason) - replaces the rule mark
   ├ visibleDays.ts          which day columns are visible (weekend data of the segment only)
   ├ shownSegments.ts        which week segments of a month are shown (+ test)
   ├ gridNav.ts              keyboard target cell across weeks (Whole week = column after Sunday); focus day for a new row
   ├ intervals.ts            new-interval defaults, interval problems, intervals as text
   ├ absenceRange.ts         several days: latest allowed end, why an end date is refused, short day names
   ├ dayChoice.ts            the day's answer, missing hours on the target, what a whole-day absence would remove (+ the notice sentence)
   ├ dayResult.ts            which lines the result calculation shows (clocked, cut, break, credited by you, doctor's visit)
   ├ dayKinds.ts             the labels: names, interval/absence options (+ "More" choices), day badges, absence lines, kinds the day menu switches
   ├ kindTones.ts            the colour of each kind (which account pays), marks in selects / menus, which days are a tinted whole day off, the tone of an off week
   ├ dayTexts.ts             problem texts, day tooltip lines, day overtime
   ├ splitWeek.ts            split week: rest and week cover of the part a shown day belongs to (caps "fill the rest" of the other month's days; their open rest)
   └ weekLabel.ts            "Week 46", "1 - 2 Oct" (segment range), "October 2026", "Weeks 40 - 44"
```

Shared logic used here (`@shared`): `weekSegmentsOfMonth`, `weekSegmentOf`,
`otherSegmentOf` (the other part of a split week), `segmentStartOf`, `monthOf`, `shiftMonth`, `monthKey` (`calendar/monthSegments.ts`);
`summarizeSegmentDays`, `combineSegments`, `monthMark`, `TimeFigures`
(`stats/segmentSummary.ts`, `stats/allocationSummary.ts`, `stats/timeFigures.ts`);
data actions `setWeekAllocation`, `fillWeekRemaining`, `clearWeekAllocations`,
`setAbsenceRange`, `setWholeDayAbsence`; `planAbsenceRange` (`rules/absenceRange.ts`); `recentProjectIds` (`stats/projectUsage.ts`,
for the picker's "Recent", computed only while the picker is open); `projectColorMap`
(`stats/projectColors.ts`, through `useProjectColors` in `@renderer/common`).

**Where state lives**

- Data (times, allocations, notes) only in the app store; every edit is a store action,
  week-wide edits use `batch` (one undo step). The timesheet keeps no copies.
- The selected month is local state of `TimesheetView`; it comes from `params.restore`
  (the sidebar, Back / Forward: the month it was left at), else from `params.date`,
  else today.
- Session-only UI state in `state/timesheetUi.ts`: expanded week segments per month
  ("2026-10" -> segment starts), rows added per segment start, the day open in the
  panel (kept when the screen is left: `leaveTimesheet`), the highlighted day, the row
  whose "Change project" search is open (and the cell F2 came from), the row that
  flashes after a change, where a new row goes (`rowPlace`).
- The month panel's collapsed state: `localStorage` key
  `timeledger.timesheet.monthPanelCollapsed`.
- Cell positions for keyboard movement in a module-level registry (`gridFocus.ts`);
  cells are found in the DOM by `data-cell="<date>|<projectId>"`, Whole week cells by
  `data-cell="week:<segment start>|<projectId>"`, weeks by `data-week="<segment start>"`.
  The layout registry key (`GridWeek.monday`) holds the segment start.

**Performance**

- Each week subscribes only to its own 7 entries (and the week-level rows of both
  parts of a split week) with a shallow compare, so an edit re-renders at most the weeks that include that day. Weeks,
  project rows and cells are memoised; a cell's props are primitives.
- The colour map keeps its identity while no project's colour changes.
- The month model and the year marks compute the month / year once per edit (cheap).

**Column widths:** set in `TimesheetView.module.css` from the width of the week list
(container query units on its inner wrapper, minus the two border pixels of a card)
and the number of day columns, so the days of all expanded week cards line up. From
wide to narrow: the label column grows to at most **400 px** (a long project name with
its receiver) and the day columns and Whole week share everything else equally - in
the content frame of a 2560 px window about 160 px each with weekends hidden (120 px
with weekends shown; with the day panel open, where the month panel goes below the
weeks, about 190 px). With less room the days stay at 88 px while the label column
gives up room down to 270 px; then the days shrink to 60 px (68 until round AA3; badges
turn into icons in narrow days, see "Day badges"), then the
label column gives up room (270 -> 144 px), then the days shrink to 52 px ("12.34"
still fits). (Until round AA2, 2026-12-02, the days stayed at 120 px and the label
column gave up room down to 196 px: at 1440 px with the month panel beside the weeks
a name like "Simulation Framework" was cut after 8 letters while every day column had
98 px. Now: 1440 px label 276 / days 86, with the day panel open 270 / 67; 1280 px
270 / 60 (day panel open 200 / 57); 1920 px 400 / 154. At 86 px the "Whole month" card still shows its week
columns' days in German, "KW 47 16.–20.": `DayHeadCell.module.css` hides them below 70 px,
below 74 px for the longer English "Week 47 16–20".) The label column is worked out as if Whole week were one more day and
Total had 76 px. **Whole week and Total always have the same width** (owner's decision
7A, 2026-11-26; `--ts-pair-w`): as wide as a day would be, at least 76 px and at most
96 px - at 96 px "Ganze Woche" / "1. – 2. Okt" and the badge "0,5 zu viel" stay on one
line (a two-decimal "0,54 zu viel" still wraps); the days get what is freed (2560 px
window: days 169, pair 96; 1920: 154 / 96; 1440: 86 / 86; 1280: 60 / 76; 1024: 66 / 76). Only where
the days are down to 52 px (day panel open on a small window) the pair follows them
down to 64 px, so the list needs no more room than before (the old minimum: Whole week
52 px, Total 76 px). Room reserved for extra weekend columns that a week does not use
goes to both alike. (Until 2026-11-26 Whole week was as wide as a day and Total 76 px.
Until 2026-11-25 the days stopped at 128 px and the
label column took everything left over, which tore a large window apart.) The month
panel beside the weeks is 272 px and grows smoothly to 304 px as the screen gets
wider than 1650 px (`.body`, `--ts-side-w`). All columns fit
down to 1024 px with weekends on; only with the day panel open on a small window does
the week list scroll sideways - all cards together, so the columns stay aligned
(sticky row labels). When the Weekends switch is off but a
weekend of the month's weeks holds data (a neighbouring month's weekend day shown in a
split week included), room for two narrow weekend columns is reserved
(`--ts-reserve`).

## How to change common things

- **Change which weeks start open:** `logic/expandedWeeks.ts`.
- **Change the "Recent" group of Add project:** `logic/weekRows.ts` (`MAX_RECENT`) and
  `RECENT_LOOKBACK_DAYS` in `week/AddProjectButton.tsx`.
- **Change the break / frame-time / core-time sentences:** the texts are in
  `i18n/en/day.ts` and `i18n/de/day.ts` (`day.rules`); the logic in
  `logic/ruleNotes.ts` and the day-head mark in `logic/dayMark.ts` (tests:
  `ruleNotes.test.ts`).
- **Change the uncredited-time line or list:** `@renderer/common` `UncreditedTime/`
  (texts: `i18n/*/uncredited.ts`; the total "50 min (0.84 h)": `totalText` in
  `uncreditedText.ts`); the numbers: `@shared/stats` `uncreditedTime.ts`.
- **Change the day panel's result calculation:** which lines: `logic/dayResult.ts`
  (+ test); the look: `panel/DayResultSection.tsx`, `panel/ResultLine.tsx`,
  `panel/DayResultSection.module.css`.
- **Texts and languages:** every text of this screen is in the dictionaries
  (`i18n/*/timesheet.ts`, `i18n/*/day.ts`); the pure helpers in `logic/` take the
  language as their first parameter. See `docs/features/languages.md`.
- **Change what "Overtime" shows:** the day rule in `@shared/rules/dayComputation.ts`,
  sums in `@shared/stats/timeFigures.ts`; display helpers `logic/dayTexts.ts`
  (`dayOvertimeHc`), `logic/weekSummary.ts` (`weekOvertimeHc`); the look is
  `week/OvertimeValue.tsx`.
- **Change keyboard behaviour of cells:** `week/HoursCell.tsx` (keys) and
  `logic/gridNav.ts` (where a move goes).
- **Change the month panel:** `month/MonthPanel.tsx`, `month/MonthTimeBlock.tsx`.
- **Change a day label or its colour:** `logic/dayKinds.ts` (names), `logic/kindTones.ts`
  (colours; + tests), the tokens `--color-kind-*` in `ui/styles/tokens.css` and the table
  in `docs/DESIGN.md`.
- **Column widths:** `TimesheetView.module.css` (`--ts-label-min`, `--ts-label-floor`,
  `--ts-day-comfort`, `--ts-day-floor`, `--ts-total-w`, `--ts-pair-max`,
  `--ts-pair-floor`; `--ts-pair-w` is the width of Whole week and Total); the figure columns of the week lines:
  `--ts-fig-*` on `.weeksInner` in `TimesheetView.module.css`, used by
  `grid-template-columns` of `.line` in `week/WeekLine.module.css` (keep `--ts-line-min`
  in sync with that template; "this week" drops out below the `@container ts-weeks`
  query in `WeekLine.module.css`).
- **Look of the hour cells:** `.wrap .input` in `week/HoursCell.module.css`; hairlines
  `.cell`, the Whole week / Total separation `.weekCol` and `.total`, the other
  month's days of a split week `.otherMonth` in `week/WeekGrid.module.css` (their day
  head title: `.titleFit` in `week/DayHeadCell.module.css`); the mini bar of a column
  head (length, room, when it hides): `week/HeadBarLine.module.css`; the tinted header rows `.headRow` in
  `week/DayHeaderRow.module.css`; the rest row in `week/RestRow.module.css`.
- **Change when the missing-hours note appears:** `missingHoursHc` in
  `logic/dayChoice.ts` (+ test).
- **Day panel width / position:** `PANEL_WIDTH` in `panel/DayPanel.tsx`, `.panel` in
  `panel/DayPanel.module.css`, `.withPanel` in `TimesheetView.module.css`.
- **Several days limit:** `MAX_ABSENCE_RANGE_DAYS` in `logic/absenceRange.ts`; which
  days are set or skipped: `planAbsenceRange` in `@shared/rules` (`absenceRange.ts`).
