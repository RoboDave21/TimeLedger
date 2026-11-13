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
