# Projects - decision log

Why the Projects screen is built the way it is. Newest entries at the top.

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
