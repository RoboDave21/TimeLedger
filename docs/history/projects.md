# Projects - decision log

Why the Projects screen is built the way it is. Newest entries at the top.

## 2026-11-27 - Empty name cell; "Which projects" holds the special views

After a project list import the owner saw the receivers (muted) in the Name column of
projects without a name and thought the import had written the PSP numbers into the
names. So the Projects list now leaves the name cell empty for them - the receiver
is in its own column, and the empty cell is exactly what is still to do (screen
readers still hear "AG... - noch ohne Namen"). The other screens keep the muted
receiver: a Timesheet row, a picker entry or a chart bar needs some label.

He also wanted to filter both ways: projects with only a receiver and projects with
only a name. Instead of a third and fourth switch next to "Nur diese zeigen", the
filter "Welche Projekte" became one drop-down (`ui/Select`) with one value: Aktiv /
Archiviert / Alle, then Ohne Namen / Ohne Empfänger / Unterpositionen ohne Namen. A
segmented control with six options does not fit the top bar at 1024 px (see the
2026-11-25 entry); a drop-down does. The quiet lines stay as hints; their buttons
only set or clear that value ("Wieder alle zeigen" goes back to the status view
chosen before, `statusBefore`). The special views include archived projects: most
projects come from a project list import as archived, and a missing name or receiver
matters the same either way - with "active only" the owner would have seen almost
nothing. Considered: combining a status with a special view (two controls) - more
to understand for no case the owner has.

## 2026-11-25 - A project needs a name or a receiver, not both

The SAP bookings of old years bring ~150 receivers TimeLedger does not know; the
owner: "the app simply takes the number and stores it in the projects; the names can
be added afterwards". So `name` may be empty when `code` is given (and `code` may stay
empty as before). Instead of storing the receiver as the name (the old import
default), the name stays empty: then the project is visibly "still to be named" and
the list can filter exactly those. Everywhere a name is shown, sorted or searched,
one rule applies - `projectName` (name, else receiver) from `@shared/projects` -
shown muted where it stands in for a name. A booking text that appends the project
name appends nothing for such a project; two projects without a name are never
"same name" duplicates. The filter is a quiet line above the list ("Nur diese
zeigen"), not a fourth segment in the top bar - that bar is already full at 1024 px.

## 2026-11-14 - Receiver column sized for the longest receiver

The Receiver column had a fixed 11rem, so a 23-character PSP element was cut at
1280 px while Name had free space. The column now takes the room the longest receiver
in the list needs (`--code-chars` x the monospace character width, plus padding and
one mark), at least 11rem and at most 20vw; only a longer receiver is cut, with the
full text in a tooltip that appears only when the text is really cut. The cap is in
`vw`, not `%`: with `table-layout: fixed` Chrome ignored a width whose `clamp()`
contained a percentage and split the free space between Name and Receiver. 20vw
(not 25vw) keeps Name readable at 1024 px. Considered: auto table layout (columns
would jump while searching or collapsing groups).

## 2026-11-14 - Focus back to the row after the context menu

Closing the row menu with Escape left the focus on the page body. The fix is in the
shared `useContextMenu` (remembers the focused element when the menu opens, gives the
focus back when it closes), so every context menu behaves the same; the Timesheet's
own copy of that logic (`TimesheetMenuProvider`) now uses the shared hook.

## 2026-11-13 - A table with group rows, one Tab stop

About fifty projects grouped by category: a native table with a `tbody` per category
and a heading row per group keeps the columns aligned across groups and gives screen
readers row / column semantics. The rows use a roving tab index (Up / Down move) and
the row action buttons have `tabIndex=-1`; keyboard users reach the same actions
through Enter, Delete and the context menu (Shift+F10). Otherwise the list would be
150+ Tab stops.

## 2026-11-13 - Delete acts at once, Archive is the answer for used projects

Deleting a never-used project loses nothing that cannot be undone, so it happens at
once with an Undo toast (DESIGN.md: prefer act + Undo over confirm). A used project
cannot be deleted (`deleteProject` refuses, past figures and bookings refer to it);
instead of a disabled button (a disabled button cannot show a tooltip) the Delete
action explains why and offers Archive in the same dialog.

## 2026-11-13 - Duplicates are hints, not errors

Same code on several projects is normal for the owner (cost-center items such as
Meetings, Training, Administration all book to the own cost center), so the mark is a
quiet icon with a tooltip, never a warning colour. Same name counts only inside one
category (an offer and its execution project often share a name).

## 2026-11-13 - Fixed palette stored as hex

Category colours are stored as hex (`Category.color`), not as token names, because
charts, exports and older data use plain colours. The palette is the five built-in
colours plus five from the light-theme project palette; all ten were chosen to work
as small dots on both themes (CategoryDot adds a ring in dark mode).

## 2026-11-13 - Pinning removed from the UI only

The owner asked for fewer concepts. The dialog no longer offers "Pinned" and nothing
shows it, but `Project.pinned` stays in the data (no format change); the picker's
`hidePinned` option is kept for now.

## 2026-11-13 - Narrow windows: shorter search, Categories as icon

At 1100 px the top bar (title, search, filter, two buttons, two status chips) did not
fit in German. Below 1280 px the search shrinks (`clamp`) and Categories shows only
its icon with the name as tooltip and accessible name; New project keeps its label as
the primary action.

## 2026-11-14 - Project colours chosen by the owner, default = category colour

Until now each project got a slot of an 8-colour palette by creation order and the
months it shared with other projects (`assignProjectColors`), so projects of one
month looked different but the owner could not choose, and a project without hours
was grey. The owner prefers **stable, chosen colours**: a project now has the
colour of its category unless he picks one in the project dialog ("Colour": "Like
category" or one of the ten palette colours). Accepted on purpose: projects of one
category look alike until he picks a colour. The creation-order rule, its tests and
the tokens `--color-project-1..8` are gone; one pure rule (`projectColor` /
`projectColorMap` in `@shared/stats`) feeds every screen. `Project.color` is
optional (hex, like `Category.color`); "Like category" stores nothing, so the
project follows later changes of its category's colour, and old data loads
unchanged. The colours are rendered like category colours in both themes (stored
hex, dots with the dot ring) - the palette was already chosen for both themes. The
palette and its button moved from the Projects feature to `@renderer/common`
(`ColourPicker`), because the project dialog lives there. The Projects list now
shows each project's dot, so the chosen colours can be seen without opening the
dialog.

## 2026-11-23 - Sub-positions for AF projects

The owner books execution ("AF") projects in SAP on sub-positions of the PSP
structure (".3.00.07" plant design, ".3.00.05.02" layout planning); the endings are
the same for all his AF projects. Approved sketches: `docs/design/import-and-subpositions/`
(s4a-s4e). Decisions:
- Which projects get sub-positions is a receiver prefix in Settings ("AF", with or
  without a leading "M"), not a category: his categories are his own. Default list
  empty for new users; every new matching project gets a copy (later changes of the
  defaults do not touch existing projects - a quiet line in Settings offers to give
  the defaults to matching projects that have none).
- A project with sub-positions is always booked on one of them: the picker shows the
  project as a heading that cannot be picked. Hours already on the project itself
  stay where they are ("Without sub-position" in Projects, their own line with the
  project number in SAP Booking) - moving them would be a guess.
- A sub-position with hours or bookings cannot be removed (like deleting a project).
- The Add project search also finds archived projects and picking one makes it active
  (owner's decision; for all projects).
- Everything per project (Insights charts, table, CSV, month panel) adds the
  sub-positions up; only the Insights side panel lists the split.

## 2026-11-23 - Long category groups draw 50 rows first

The project list import adds ~1000 archived projects. With "All", the Projects
screen drew ~1500 rows (projects plus AF sub-position rows), which took ~0.7 s in the
production build (every row has three icon buttons with tooltips). A group now draws
its first 50 rows and a "Show all n" row; a new search or filter shortens it again.
Measured with a fictitious list: "All" ~0.1 s. Virtual scrolling was not used - the
table, its sticky header and keyboard handling stay as they are, and searching (the
usual way to find an archived project) narrows the list anyway. The "Add project"
search with ~1250 matches stays under 0.1 s per keystroke and was left unchanged.

## 2026-11-27 - Sub-positions without a name; only booked ones for SAP imports

Many of the owner's sub-positions were created by the SAP bookings import while
Settings > Sub-positions was empty, so they carry only their ending as name. One pure
rule decides "without a real name" (`isUnnamedSubPosition`: empty, the ending with or
without the dot, the full receiver with or without "M") for the Settings repair line
and the Projects filter "Unterpositionen ohne Namen". A real name is never
overwritten - a name like "Phase 2" or another ending's number counts as real.
The SAP bookings import now gives a **new project only the sub-positions booked**:
his AF / EN projects use different subsets, and a full default list on every new
project created rows nobody books on. The project list import asks Yes / No per list
instead of giving the list silently.

## 2026-11-27 - First sub-positions for a project with hours on itself

A review found that giving a project its first sub-positions (project dialog, "Add
all" in Settings) left its existing hours on the bare receiver: SAP Booking then
booked them on the project number without an ending, and the picker no longer
offered the project itself. Both places now ask where those hours go - one of the
sub-positions or "Keep them on 'Without sub-position'" - with nothing chosen at
first, so nothing moves unasked (the owner may want some on the bare number). Moving
works like "Change project" of a week row (cell by cell, notes kept, booking records
untouched); when some hours are marked as booked the question says that SAP Booking
will show them as changed after booking. Saving and moving are one undo step.
Only for the *first* sub-positions: a project that already has some and still has
bare hours shows them as "Without sub-position", as before.

## 2026-12-02 - Spellings of a receiver in SAP (round Y, Y5)

SAP changed AG/AF receivers to MAG/MAF (AG100123 until 03/2025, MAG100123 since
04/2025). Before, a project had one receiver and the SAP bookings import replaced it
with the newest spelling, so a booking of an old month copied a spelling SAP did not
have then. The owner chose variant A of `docs/design/round-y/spelling-history.html`
with every recommendation: **one project** that remembers which spelling applied
from which month (1a), the spelling **valid then** for old months (2a - assumed: SAP
expects the old spelling for an old month; not confirmed whether SAP would also
accept the new one), a quiet second line under the receiver (3a), re-dropping files
with "Only learn the spellings" (4a), the timesheet row shows the week's spelling (5a).

- Stored as an optional `Project.spellings: { code, from? }[]` beside `code` rather
  than replacing `code`: every existing reader of `code` (matching, search, duplicate
  hints, exports) keeps working with today's receiver, and only the places that need
  the spelling of a month ask for it (`codeInMonth`). The last entry is always `code`;
  a project with one spelling stores nothing, so old data and the project list import
  are unchanged. No format version bump.
- **Month granularity**: SAP periods are months or weeks; a week counts in the month
  of its Thursday (ISO rule). A change in the middle of a month cannot be expressed -
  not needed for the AG/MAG changeover.
- The dialog edits the list only when touched, and removing a spelling gives its
  months to the one before; the last spelling (the receiver) cannot be removed there -
  it changes with the receiver field.
- Demo: "Hall 7 Extension" (AF100800 -> MAF100800 last month) shows the feature in
  the browser preview.

## 2026-12-02 - The Categories button becomes a category filter (round Z, Z2)

The owner found the Categories button odd: it opened the category management (a
dialog that rises in), with the switch "Add the project name to the SAP booking text"
in it, while what he wanted from the button was to **filter** the list (only offers,
only execution projects, ...).

- The button is now a filter like "Which projects": a normal `DropdownMenu` with one
  tickable entry per category, "All categories" to reset, and "Edit categories…"
  below a line. No new component: the shared `Menu` got `checked` (a
  `menuitemcheckbox`; the menu stays open while ticking, so several can be chosen in a
  row) and `detail` (the count). A `Select` could not hold several choices or the
  "Edit categories…" command.
- **Counts follow the other filters** (Which projects, search), so the number says
  what the list will show after ticking; the categories dialog still counts all
  projects. The dialog now counts projects without a name too (before it counted only
  named ones, a side effect of building the example text).
- The filter lives in `projectsUi` like the other view state: kept while the app runs
  and when coming back to the screen, not saved. A deleted category drops out of the
  filter instead of leaving an empty list behind.
- The categories dialog was already the standard `Modal` (the same "rise" animation as
  every dialog); it stays one, now opened only through "Edit categories…", and is
  medium-sized because the switch line is gone.
- The top bar needed new steps (`@container topbar-slot` 600 / 480 / 400 px): a filter
  label naming the choice is wider than the old icon-only Categories button, and in
  the browser preview at 1400 px (wide page padding) the controls already ran into the
  Flextime chip. The bar itself may now shrink (`min-width: 0`), so the search gives
  way first.

## 2026-12-02 - Merging AG / MAG pairs into one project (round Z, Z3)

Since 0.5.13 a project remembers its spellings in SAP, but older data still holds
AG100123 and MAG100123 as two projects. The owner saw only "Ein anderes Projekt
dieser Kategorie hat denselben Namen." with a copy icon, read it as a button that
copies, and had no way to bring the two together.

- **A pair** is the same receiver apart from an "M" before AG / AF - the rule the
  imports already match with (`receiverMatchKey`; the project list import's
  `matchKey` now calls it, so there is one rule). The same spelling twice stays the
  ordinary "same receiver" hint: those can be two offers on one PSP element.
- **The hint** is a line under the name with a merge icon and a text action, not an
  icon-only mark: the owner did not understand the mark. The generic duplicate marks
  got an info icon and a tooltip that says "possible duplicate, only a hint"; the
  other spelling of a pair no longer counts as "same name" (one hint per fact).
- **The newer spelling's project stays** (its id and receiver): its receiver is the
  current one, and the spellings end with it. Which name, category, colour and note
  stay is the owner's choice, preselected from the project used more recently;
  only fields that differ are asked, so the usual case (same name, same category)
  is one click. Notes default to "both".
- **Spellings from the months used** (hours and booked items): the older spelling
  until the month before the newer one's first month. With an overlap the change
  still comes where the newer spelling starts - from then on SAP had the new one -
  and the dialog names the older project's hours that are then booked with the new
  spelling; the owner can move the month in "Schreibweisen in SAP".
- **Booking records move along**, items added up per date / target / scope within a
  record, so the booked state is the same as before; the lines keep the receiver
  they were copied with (they are history). The booking history keys its lines by
  target + position now (two lines of one target are possible).
- **Session state of other screens** (rows added by hand in a week or in the month
  card, the Insights panel) follows through a small event `onProjectsMerged` in the
  data layer - features may not import each other. Undo does not move those back:
  they are empty rows, harmless on the kept project.
- No data format change and no main-process change: the result only uses fields that
  exist (`Project.spellings`, rows, records).

## 2026-12-09 - EN / MEN count as one project, like AG / MAG

The owner imported his projects and saw no merge offer for EN300056 / MEN300056
(fictitious number here), while AF / MAF worked. The leading-"M" rule
(`receiverMatchKey`) only knew AG and AF. EN got the "M" at the same changeover (his
sub-position settings already treat EN and MEN as one kind), so the rule now also
drops an "M" before "EN" - only when a digit follows, so a code that merely starts
with the letters MEN is not touched. The same rule drives the imports' matching
(project list, SAP bookings, data areas) and the merge offer, so all of them now
treat EN / MEN alike. The project list import's own copy of the check now uses
`hasMSpelling`, so there is one rule.
