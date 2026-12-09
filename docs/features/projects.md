# Projects

The screen that keeps the list of things hours are booked to tidy: create, edit,
archive, restore and delete projects, filter them by category, and manage categories. Code:
`src/renderer/features/projects/`. Decisions: `docs/history/projects.md`.

## What the user sees

- **Top bar:** a search field (matches name and receiver; every typed word must appear,
  any order - the same rule as the project picker; Escape clears it), the filter
  **Which projects** ("Welche Projekte", a drop-down `ui/Select`): **Active /
  Archived / All** (default Active), then below a thin line the special views
  **Without a name** ("Ohne Namen": only a receiver), **Without a receiver** ("Ohne
  Empfänger": only a name) and **Sub-positions without a name** ("Unterpositionen
  ohne Namen"). The special views show active and archived projects alike (most
  projects of a project list import are archived; what is missing is the same
  either way). One value, one filter (`filter` in `state/projectsUi.ts`,
  `matchesFilter` in `logic/projectList.ts`); the search narrows any of them.
  Then the **category filter** (see "Category filter" below) and the primary **New
  project**. The search gets shorter in narrow windows. The rest adapts to the room
  actually left next to the status chips (measured on the top-bar slot,
  `@container topbar-slot`, so nothing runs into the Flextime chip): under 600 px New
  project and the category filter without a choice show only their icon (name in the
  tooltip); under 480 px "Which projects" is narrower and a chosen category keeps its
  name but loses the folder icon; under 400 px the category filter is icon-only even
  with a choice (the tooltip names it, the coloured edge shows a filter is on); under
  360 px (1024 px next to the window buttons) the search is 5rem wide. Search,
  "Which projects", the category filter, sort and collapsed groups are remembered
  while the app runs - also when leaving the screen and coming back
  (`state/projectsUi.ts`) - not saved.
- **The list** is grouped by category in category order (each group heading is a
  button: collapse / expand, with the number of projects; Left / Right also work).
  Projects whose category no longer exists come last under "Without category".
  Columns: **Name** (with the project's colour dot - its own colour or its
  category's, see "Project colour" below), **Receiver** (German "Empfänger"; the SAP receiver: PSP element
  or cost center - stored as `Project.code`),
  **Hours** (all hours ever assigned, single days and whole weeks - `useProjectUsage`)
  and **Last used** ("9 Nov 2026"; "never" when no hours yet). Sorted by name; a click
  on the Hours or Last used heading sorts by that (most first), another click reverses;
  Name returns to the default. The Receiver column is as wide as the longest receiver
  in the list needs (at least 11rem, at most a fifth of the window, `--code-chars`
  set by `ProjectList`); only a receiver longer than that is cut with "..." and then
  shows in full in a tooltip (`list/CodeText.tsx`).
- **Marks** (quiet, icon + tooltip, also read by screen readers):
  - **Archived:** the row is muted and carries an "Archived" badge.
  - **No receiver:** an amber warning icon in the Receiver column - the project cannot
    be booked in SAP until it has one.
  - **Possible duplicate:** a small info icon (not a copy icon - the owner read that
    as a button that copies something) next to the receiver when another project
    has the same receiver (case and spaces ignored) - except when that receiver is the
    own cost center from the profile: several cost-center items (meetings, training,
    ...) are booked there on purpose, so they get no hint (`logic/duplicateHints.ts`).
    Next to the name when another project in the same category has the same name
    (not for the other spelling of a pair, see below). The tooltip starts "Möglicher
    Doppelgänger" and says it is only a hint - the owner really has such cases (two
    offers booked to one PSP element).
  - **One SAP project in two spellings** (AG100123 and MAG100123): under the name a
    quiet line with a merge icon "Gleiche Nummer wie MAG100123" and the text action
    **Zusammenlegen…** (`common/ProjectMerge/MergeHint.tsx`; the tooltip says SAP put
    an "M" in front at a changeover and merging loses nothing). In a narrow window
    the action wraps below the text. See "Merging AG / MAG pairs".
- **Row actions:** a click or Enter opens the project dialog (`ProjectFormDialog`, edit
  mode: name, code, category, colour). The receiver field has no "optional" mark; its
  hint says it can be added later, but SAP cannot book the hours without it. A
  project needs a **name or a receiver**, not both (see "Projects without a name");
  with both empty the dialog says "Namen oder Empfänger eingeben". Other screens can ask for this dialog with
  `goTo('projects', { projectId })` (Insights' "Open in Projects"). Edit / Archive or Restore / Delete appear as quiet icon
  buttons when the row is hovered or focused, and in the context menu (right click,
  Shift+F10 or the context-menu key); for a pair the menu also has **Mit MAG100123
  zusammenlegen…**. Closing the menu (Escape, Tab, a click outside)
  puts the focus back on the row, so the arrow keys, Enter and Delete keep working
  (the shared `useContextMenu` does this for every context menu). Delete key = Delete.
- **Archive / Restore** act at once and show a toast with Undo. Archived projects are no
  longer offered when assigning hours (pickers), their hours stay.
- **Delete** works only for a project nothing refers to (no day or week-level hours, no
  SAP booking; `deleteProject` refuses otherwise). Then it is deleted at once with an
  Undo toast. For a used project a dialog explains why it cannot be deleted and offers
  **Archive instead** (or just explains, when it is already archived).
- **Keyboard:** the list is one Tab stop; Up / Down / Home / End move between visible
  rows (collapsed groups are skipped), Enter opens, Delete deletes. The row action
  buttons are not Tab stops (reached through the context menu instead) so fifty
  projects do not mean a hundred and fifty Tab presses.
- **Long groups:** a category group draws its first 50 rows, then a row "Showing 50
  of 758. Show all 758" ("50 von 758 angezeigt. Alle 758 zeigen"); the button draws
  the whole group. A new search or filter shortens long groups again. This keeps
  "Archived" / "All" quick with ~1000 archived projects from a project list import
  (~0.1 s instead of ~0.7 s for 1500 rows); the arrow keys move through the drawn rows
  (`GROUP_ROW_LIMIT`, `shownRows` in `logic/projectList.ts`, `list/MoreRowsRow.tsx`).
- **Empty state** (no projects at all): one sentence, **New project** and **Go to
  Import** (opens Import > Project list). When the search or filter hides everything: "No matching projects" with
  **Show all projects** (clears the search, filter All - also from a special view -
  and the category filter). With a category filter on, the title is "No projects in
  this selection" ("Keine Projekte in dieser Auswahl") with the same button
  (`resetProjectFilters`).
- **Pinning is not shown anywhere** (the owner asked for fewer concepts). The data field
  `Project.pinned` stays; the project dialog no longer offers it and the only picker
  (timesheet "Add project") already hides the Pinned group.

## Projects without a name

The SAP bookings import of old years meets many receivers TimeLedger does not know;
the owner wants them taken over with **only their number** and named later. So a
project needs a name **or** a receiver (`Project.code`), not both
(`addProject` / `updateProject` refuse only when both are empty; the dialog's name
hint: "Darf leer bleiben, wenn der Empfänger angegeben ist").

- **The Projects list leaves the name cell empty** (only the colour dot): the
  receiver is in the Receiver column, and an empty name is exactly what is still
  to do. Screen readers hear "AG100940.001 - noch ohne Namen" in that cell
  (`list/ProjectRow.tsx`). Before, the cell showed the receiver muted - the owner
  read that as "the import wrote the number into the name".
- **Every other screen shows its receiver where the name would be**, muted, so it
  is visibly "still to be named" (tooltip "AG100940.001 - noch ohne Namen") - a row
  there needs some label: `ProjectLabel`, the project picker, the Timesheet's rows
  (the receiver is not repeated) and month panel, Insights (charts, table, side
  panel, CSV), the SAP Booking screen (line name = receiver), toasts and dialogs.
  One rule for all: `projectName` / `isUnnamed` in `@shared/projects` (`names.ts`).
- **Sorting and search** use that shown name, so such projects sort by their receiver
  among the others; the search finds them by receiver as before.
- **Booking text:** a category that appends the project name to the SAP text appends
  nothing for a project without a name (there is none).
- **Duplicate hints:** projects without a name never count as "same name".
- **The Projects list** shows a quiet line above the list when there are such
  projects: "4 Projekte haben noch keinen Namen, nur einen Empfänger." with
  **Nur diese zeigen** / **Wieder alle zeigen** (`list/UnnamedLine.tsx`). The button
  only sets the filter "Which projects" to **Ohne Namen** - or back to the status
  view chosen before (Active / Archived / All; `toggleSpecialFilter`). Naming one
  is the usual edit in the project dialog; the project list import names them too
  (`project-list-import.md`).
- **The other way round:** the filter **Ohne Empfänger** shows projects with only
  a name (they also carry the amber "no receiver" mark). The project list import
  never fills a receiver by matching names - names are not unique.
- Data: `name: ""` - older data always has a name and loads unchanged; nothing is
  converted.
- **Sub-positions without a name:** a second quiet line "3 Projekte haben
  Unterpositionen ohne Namen." with **Nur diese zeigen** / **Wieder alle zeigen**
  (`list/UnnamedSubsLine.tsx`; sets the filter to **Unterpositionen ohne Namen**,
  so it and "Ohne Namen" exclude each other). It shows those projects; their sub-position rows are always visible under
  them, the unnamed ones fainter. Same rule as the name repair in Settings
  (`hasUnnamedSubPositions`); naming one is the usual edit in the project dialog or
  "Take over ..." in Settings > Sub-positions.

## Sub-positions

Some projects - execution projects ("AF100001"), maybe development projects
("EN...") - are booked in SAP not on the project itself but on **sub-positions** of
its PSP structure: the project number + an ending ("AF100001.3.00.07" = plant
design). The ending is the same for all projects of one number beginning. Offer projects
("AG100100.010") and everything else are booked on their own receiver, as before.

- **Data:** `Project.subPositions: { id, name, ending }[]` (omitted = none). Hours,
  booked items and booking lines refer to `projectId` + optional `subPositionId`
  (a *target*; `targetKey` in `@shared/projects` writes it as one string,
  "prj-x/sub-y"). The full receiver is always derived (`fullReceiver`: project code +
  ending), never stored. Wherever a project is shown with its hours (charts, top
  projects, table, CSV, month panel, project usage), its sub-positions add up into it.
- **Which projects get them:** Settings > Sub-positions holds **lists**, one per
  number beginning (internally "kinds", `settings.subPositions.kinds`,
  `@shared/projects` `subPositionKinds.ts`; the UI never says "kind"). Each list has
  **receiver beginnings** (upper case, e.g. "AF" and "MAF") and its own **entries**
  (name + ending, `defaults`). A receiver belongs to a list when it starts with one
  of its beginnings (case ignored, `kindForReceiver`); when beginnings of several
  lists fit, the **longest wins** ("AF1" before "AF"). There is no hidden "M" rule:
  what is listed is what matches. A beginning can be in one list only. New users get
  one list "AF", "MAF" without entries. A new project of a list gets a copy of its
  entries when it is created in the project dialog (it starts with them, editable
  before saving) or by `addProject`; the **project list import asks** per list
  (Yes / No); the **SAP bookings import** gives a new project **only the
  sub-positions booked**, named from the list entry with that ending
  (`listNameForEnding`, else the ending itself). A project's own sub-positions never
  follow later changes of the list by themselves.
- **The list and existing projects** (`@shared/projects` `subPositionLists.ts`; all
  count archived projects too):
  - a new entry can be added to the projects of the list that have sub-positions
    but lack its ending (`projectsLackingEnding`, `withEntryAdded`) - asked under
    the new row in Settings, one undo step;
  - projects of the list without any sub-positions get the whole list on "Add all"
    (`projectsWithoutSubPositions`). When some of them already have hours on the
    project itself, "Add all" first asks in place where those hours go ("2 of these
    projects already have 12.00 h on the project itself. Where should they go?"): one
    of the list's sub-positions (by ending, for each project) or "Keep them on
    "Without sub-position"". Nothing moves without that choice; giving and moving
    are one undo step (`giveDefaultSubPositions(kindId, moveToEnding)` in
    `actions/bareHoursActions.ts`);
  - a sub-position **without a real name** is one whose name is empty, its ending
    (with or without the dot) or its full receiver (with or without a leading "M"):
    `isUnnamedSubPosition`. Per named entry, the projects of the list with such a
    sub-position of the same ending (`nameRepairs`) can be named from the list in
    one undo step (`withNamesRepaired`); a real name is never overwritten;
  - renaming or removing an entry changes no project.
- **Old settings** (0.3.0 stored `{ prefix, defaults }`) are converted on load
  (`normalizeSubPositionSettings`, in main's `normalizeAppData` and the browser
  preview): prefix "AF" becomes one kind with "AF" and "MAF" (exactly what matched
  before) and the same defaults; an empty prefix becomes no kind, or a kind without
  beginnings that keeps the defaults when there were some.
- **The list:** under a project with sub-positions one quiet indented row per
  sub-position: name, full receiver (project number muted, ending stressed), its hours
  and last use (`targetUsage`). A sub-position without a real name is fainter, with the
  tooltip "AF100977.3.00.07 - noch ohne Namen". Hours still on the project itself (from before it had
  sub-positions) get a row "Without sub-position". The project row shows the sum. A
  click on such a row opens the project dialog; the rows are no Tab stops. The search
  also matches sub-position names and full receivers.
- **The dialog:** for a project whose receiver belongs to a kind, or that already has
  sub-positions, the dialog is wider (receiver and category side by side; receiver
  hint "The project's PSP element, without a sub-position") and shows
  **Sub-positions**: per row name, ending (a missing dot is added), its hours or "only
  here" when the ending is not one of its kind's defaults (tooltip "Not one of the
  sub-positions of the AF projects in Settings"), and remove. A new project's rows
  follow the kind of the receiver typed (typing "EN..." shows the EN defaults) until
  the user edits a row. A sub-position that
  hours or bookings refer to cannot be removed (the X is off, a tooltip says why;
  `updateProject` refuses too). "Add sub-position" adds an empty row. Saving checks:
  every row needs a name and an ending, no ending twice. Saving is one undo step.
- **First sub-positions for a project with hours on itself:** when an edit gives a
  project its first sub-positions and it already has day or "Whole week" hours on the
  project itself, the dialog asks below the rows: "This project already has 12.00 h
  on the project itself, from before it had sub-positions. Where should they go?"
  with a choice of its sub-positions or "Keep them on "Without sub-position"" (and,
  when some are marked as booked, that SAP Booking will then show them as changed
  after booking). Nothing is chosen at first and saving waits for a choice. Moving
  adds them cell by cell to the sub-position (notes kept, like "Change project" of a
  week row); booking records are not touched. Saving and moving are one undo step
  (`updateProjectMovingBareHours`; pure logic `bareHoursOf`, `withBareHoursMoved` in
  `@shared/projects/bareHours.ts`).
- **Deleting a sub-position** is only possible while nothing refers to it
  (`isSubPositionReferenced`), like deleting a project.

Old data (format 1) stored such projects with the full receiver as code; the
conversion to format 2 is described in `docs/features/data-storage.md`.

## Spellings in SAP

SAP changed how it writes some receivers: AG100123 until 03/2025, MAG100123 since
04/2025 (AF / MAF alike). It is **one project**; it remembers which spelling SAP had
from when, so a booking of an old month uses the spelling of then (decided in round
Y, variant A: `docs/design/round-y/spelling-history.html`).

- **Data:** optional `Project.spellings: { code, from? }[]` - oldest first, `from` =
  the first month ("YYYY-MM") a spelling applies, the first one without (from the
  beginning). The last one is always the project's `code` (the receiver shown at the
  top; editing the receiver edits it). A project with one spelling stores nothing.
  Always read through `spellingsOf(project)` (cleaned: sorted, one per month,
  neighbours with the same spelling joined, empty codes dropped). Pure logic in
  `src/shared/projects/spellings.ts` (`codeInMonth`, `receiverOn`, `spellingParts`,
  the dialog's edits), hours per spelling `spellingUsage.ts`, learning from SAP files
  `spellingFacts.ts` (see sap-bookings-import.md "Spellings in SAP").
- **List row** (A1): under the receiver a quiet second line with the spelling before
  the current one, "bis 03/2025 AG100123" (`common/Spellings/SpellingLine.tsx`). Its
  tooltip lists every spelling with its range and hours ("AG100123 · Jan 2024 – Mär
  2025 · 315,5 h", the current one "seit Apr 2025"; a first spelling without hours
  "von Anfang an").
- **Dialog** (A2, edit only, when the project has a receiver): field **Schreibweisen
  in SAP** / **Spellings in SAP** before Colour (`SpellingsEditor.tsx`). With one
  spelling only the button **+ Frühere Schreibweise** (it suggests the receiver
  without its leading "M" for AG/AF/EN). With more: a thin time bar (months with hours,
  `SpellingsBar.tsx`), then one row per spelling - the spelling, "gilt ab" (the first
  "von Anfang an", the others a month + year pick, `MonthField.tsx`), the range and
  its hours (live while editing), and an X (not on the last: that is the receiver).
  An added row has a text field for the spelling; saving waits until it is filled.
  Removing a spelling gives its months to the one before. The hint below: "„Für SAP
  kopieren" nimmt in jedem Monat die Schreibweise, die dann galt." The list is saved
  only when touched (`updateProject` stores it cleaned: `withStoredSpellings`).
- **Where the spelling of then is used:** the SAP Booking screen and "Copy for SAP"
  (booking-logic.md), the timesheet's row receiver (timesheet.md), booking records
  from the SAP bookings import. **Matching** a receiver still ignores a leading "M",
  so all spellings find the project.
- The project list import leaves the spellings alone; the SAP bookings import fills
  them (and "Only learn the spellings" for files imported before).
- **Demo:** "Hall 7 Extension" has AF100800 until last-but-one month, MAF100800 since
  last month.

## Merging AG / MAG pairs

Data from before 0.5.13 (spellings were not remembered) can hold one SAP project as
**two projects**, AG100123 and MAG100123. The Projects screen offers to bring them
together into one project with a spelling history; nothing is lost.

- **Which projects are a pair** (`@shared/projects` `mergePairs.ts`): the same
  receiver apart from a leading "M" before AG / AF, or before EN and a digit (MEN = EN, since 2026-12-09; case and spaces ignored; the same
  `receiverMatchKey` the imports match with; AF / MAF projects with sub-positions
  hold the project number as receiver anyway). The same spelling twice is the
  ordinary "same receiver" hint, not a pair. A pair shows the merge line in both
  rows, "Mit … zusammenlegen…" in both row menus, and the same line in the project
  dialog (edit; it closes and opens the merge dialog).
- **The merge dialog** (`merge/MergeDialog.tsx`, the standard `Modal`): both projects
  side by side - older / newer spelling, name with its colour, receiver, category
  (and "Archived"), hours in total, "Stunden Aug 2026 – Nov 2026", what is booked in
  SAP, the note (`MergeSide.tsx`, figures `logic/mergeFacts.ts`). **Was bleibt** asks
  only for the fields that differ - name, category, colour, note (also **Beide**,
  joined) - as a segmented choice (`MergeChoices.tsx`); preselected is the project
  used more recently (the newer spelling when both end in the same month). When
  nothing differs one sentence says so. **Ergebnis** in one line: "Ein Projekt: Pump
  Station Offer · AG100150.010 bis 10/2026, MAG100150.010 seit 11/2026 · 36 h", the
  overlap note when there is one (amber), what moves, and that the months can be
  changed later under "Schreibweisen in SAP". **Zusammenlegen** / **Abbrechen**.
- **The merge** (`mergeProjects.ts`, `mergeTargets.ts`; one undo step
  `mergeProjectPair` in `actions/projectMergeActions.ts`; a toast with Undo like
  Archive / Delete): the project with the newer spelling stays (its id and receiver)
  and takes everything of the other:
  - day hours and "Ganze Woche" hours; both in one cell are added up, both notes kept
    on two lines (`joinNotes`, as "Change project" does);
  - SAP booking records: the booked items move (two on one date and target in a
    record are added up), so what was booked for either counts as booked for the kept
    project; the records' lines keep the receiver they were copied with (history);
  - sub-positions: joined by ending like the format-2 conversion; the kept one's name
    and id win, an ending only the other has is added (its id kept);
  - active if either is, pinned if either is, the earlier creation date; name,
    category, colour and note as chosen;
  - session state of other screens that holds project ids follows
    (`onProjectsMerged`): rows added by hand to a week or to the "Whole month" card,
    the Insights side panel.

  Then the other project is removed. Undo restores the data exactly (rows added by
  hand stay on the kept project - they are empty rows).
- **Spellings** (`mergeSpellings.ts`), from the months each project was used - its
  hours and its SAP bookings: the older spelling runs until the month before the
  newer one's first month. When they overlap (the older one also has months from
  then on), the change still comes where the newer spelling starts and the dialog
  says so ("AG… hat auch ab 11/2026 Stunden (1,5 h). Der Wechsel kommt auf 11/2026,
  wo MAG… beginnt: Diese Stunden werden dann als MAG… gebucht."). The newer one
  without hours: the change comes after the older one's last month; neither with
  hours: only the newer spelling. Spellings a project already remembers stay on its
  side of the change. The owner can correct it afterwards in the project dialog's
  "Schreibweisen in SAP".
- Data format unchanged (it writes only what already exists: projects with
  `spellings`, rows, records); the main process is untouched.
- **Demo:** "Pump Station" (AG100150.010, hours four to two months back and one day
  last month) and "Pump Station Offer" (MAG100150.010, from last month on) in
  "Angebote" (`src/shared/demo/demoSpellingPair.ts`).

## Project colour

The project dialog (new and edit) has one small field **Colour** (German "Farbe"):
a colour button that opens the palette. Its first choice is **Like category**
("Wie Kategorie", the default; the field then says so next to the button), below
it the ten palette colours. "Like category" stores nothing (`Project.color`
omitted), so the project follows its category - also when the category's colour
is changed later. A picked colour is stored as hex in `Project.color`. That colour
is used wherever the project is coloured (`docs/DESIGN.md`, "Project colours").
Saving the dialog is one undo step (`updateProject`; `color: null` removes the own
colour). Old data without the field loads unchanged and follows its category.

## Category filter

The button after "Which projects" filters the list by category
(`CategoryFilter.tsx`, pure logic `logic/categoryFilter.ts`). It reads **All
categories** ("Alle Kategorien"), the name of the one chosen category ("Offers"), or
"2 categories" ("2 Kategorien"); while a filter is on its edge is coloured. A click
(or Down) opens a normal drop-down menu (`DropdownMenu`, the app's menu style):

- **All categories** - ticked when nothing is chosen; picking it resets the filter.
- one **tickable entry per category**, in category order, with its colour dot and the
  number of projects that "Which projects" and the search let through (so it says
  what the list will show; a category with none shows 0). Projects whose category no
  longer exists appear as **Without category** at the end, only when there are such
  projects. Several categories can be ticked; the menu stays open while ticking
  (Space / Enter / click), Escape or a click outside closes it.
- below a line **Edit categories…** ("Kategorien bearbeiten…") - opens the categories
  dialog.

The list then shows only the groups of the chosen categories; the filter combines
with the search and "Which projects". A chosen category that is deleted drops out of
the filter (`activeCategoryKeys`); when none is left, the filter is off.

## Categories dialog

Opened with **Edit categories…** in the category filter: a normal centred dialog
(`Modal`, like the app's other dialogs). Every change applies at once and is one undo
step (no Save button); **Done** closes. Per category, in category order:

- **Colour** - a button with the colour dot opens a small palette of ten fixed colours
  (`ColourPicker` and `palette.ts` in `@renderer/common`, shared with the project
  dialog: the built-in category colours plus five more mid-tone colours; stored as
  hex because charts and exports need a plain colour). Projects without an own
  colour take the new colour at once. A
  colour from older data that is not in the palette is kept and shown as "Current
  colour" until another one is picked.
- **Name** - saved on Enter or when leaving the field, Escape reverts. An empty name
  is not saved: the old name comes back and a short note below the field says "Not
  saved. A category needs a name." Built-in categories show their translated default
  name (`categoryDisplayName`) until renamed.
- **Number of projects** (all of them, archived and without a name included),
  **Move up / Move down**, **Delete** - only when the category has no projects;
  otherwise a toast explains: "To delete the category, first move its projects to
  another category." Deleting shows an Undo toast.
- Whether a category's booking text gets the project name is no longer set here but
  in **Settings > SAP booking format > Project name in the booking text**
  (`settings.md`).
- **Add category** (footer) adds "New category" with the next unused palette colour and
  puts the cursor into its name with the text selected, so typing replaces it.

## Files

| File                                                                                          | Purpose                                                                           |
| --------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| `ProjectsView.tsx` (+ `.module.css`)                                                          | Screen: list / empty states, which dialog is open                                 |
| `ProjectsTopBar.tsx`                                                                          | Search, filter, category filter, New project in the top bar                       |
| `CategoryFilter.tsx`                                                                          | The category filter button and its menu (incl. "Edit categories…")                |
| `useProjectCommands.ts`                                                                       | Archive / restore / delete / merge with toasts and the "cannot delete" dialog     |
| `list/ProjectList.tsx` (+ `.module.css`)                                                      | Table, keyboard, context menu                                                     |
| `list/ListHeader.tsx`, `list/GroupHeader.tsx`, `list/ProjectRow.tsx`, `list/ProjectMarks.tsx` | Column headings (sorting), group headings, one row, the warning / duplicate marks |
| `list/CodeText.tsx`                                                                           | The receiver in a row; tooltip with the full text when it is cut                  |
| `categories/CategoriesDialog.tsx` (+ `.module.css`), `categories/CategoryItem.tsx`            | The categories dialog (colour button: `ColourPicker` in `@renderer/common`)       |
| `state/projectsUi.ts`                                                                         | Session state: search, filter (and the status view before a special one), category filter, sort, collapsed groups |
| `logic/projectList.ts` (+ test)                                                               | Filter (status and special views), sort, group, visible row order                 |
| `logic/categoryFilter.ts` (+ test)                                                            | Category filter: chosen categories still existing, counts per category, match     |
| `logic/duplicateHints.ts` (+ test)                                                            | Same receiver / same name hints, merge partners (AG / MAG)                        |
| `merge/MergeDialog.tsx` (+ `.module.css`), `merge/MergeSide.tsx`, `merge/MergeChoices.tsx`, `merge/mergeText.ts` | The merge dialog: both projects, what stays, the result line |
| `logic/mergeFacts.ts` (+ test)                                                                | The merge dialog's figures per project, which fields differ                       |
| `list/SubPositionRows.tsx` (+ `.module.css`)                                                  | The sub-position rows under a project (and "Without sub-position")                |
| `list/UnnamedLine.tsx`, `list/UnnamedSubsLine.tsx`                                            | "N projects have no name yet" / "... sub-positions without a name" with "Show only these" (sets the filter) |

The merge line of a pair is `common/ProjectMerge/MergeHint.tsx` (list row and project
dialog). The spellings UI lives in `src/renderer/common/Spellings/` (shared by the list row and
the project dialog): `SpellingLine.tsx`, `SpellingsEditor.tsx`, `SpellingsBar.tsx`,
`MonthField.tsx`, `useSpellingsEdit.ts`, `spellingText.ts`, `Spellings.module.css`.

Texts: `i18n/en/projects.ts`, `i18n/de/projects.ts`; spellings `i18n/*/spellings.ts`.
