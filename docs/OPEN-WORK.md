# Open work - for the planning chat

This file is the hand-over between planning chats. It lists what the owner has asked
for and what is still open, in the order to do it. **Implementing sub-chats do not
need it** - it is for the chat that plans, briefs and reviews. Keep it current: remove
an item when it is committed, add what the owner asks for.

Last updated: 2026-11-14 (evening).

## How the work is organised

- The owner chats in German and is not a programmer: answer in German, plain words,
  say what changed on screen, not which files.
- One **planning chat** talks to the owner, writes the briefs and reviews. The work
  itself runs in **separate visible sub-chats, one at a time** (they share this
  checkout, so never two at once). Every change round goes to a sub-chat; only tiny
  review fixes are done in the planning chat.
- Sub-chats **do not commit**. The planning chat reviews, then commits and pushes to
  `origin main` right away.
- A brief names: the owner's reason in his own words, the exact behaviour wanted, what
  must keep working, what is out of scope, how to verify, what the report must contain.
  Sub-chats never read `private/` or `.dev-data/` and never start Electron
  (`npm run dev`), because the owner may have the real app open - they use
  `npm run dev:web` (port 5199, demo data, `?reset`).
- Review routine after each sub-chat: read its report; `npm run typecheck`, `npm test`,
  `npm run build`; look at file sizes; scan for company data in tracked files; look at
  the result in the browser preview at 1280x800 and at 1024x640, light and dark; then
  commit, push, and tell the owner what changed and which decisions he might see
  differently. Stop the preview server before the next sub-chat starts (same port).
- `npm run build` also refreshes what the owner's desktop test shortcut starts.
- For bigger visual or flow changes, show the owner a small sketch first. A sketch does
  not guarantee he likes the real thing (the boxed cells were approved as a sketch and
  rejected on screen) - keep such changes easy to adjust.

## What the owner cares about

- "It must be intuitive and logical by itself - I do not want to explain it to anyone."
- Calm screens: little text, no boxes around every value, nothing cramped to an edge.
- White means "you can type here"; read-only values are tinted. Sums are visibly sums.
- Over-assignment in a week is the one real error (strong red). A rest that stays on
  the cost center is normal.
- He books to SAP by hand and checks it himself; booking status per week is not
  important to him.

## Queue

All change rounds of 2026-11-14 are committed (SAP statement findings, Timesheet
polish 2, SAP Booking and navigation, window frame). The owner said to work through
the queue without asking for confirmation in between; only his own choices wait.

### 1. App icon (waits for the owner's choice)

Five concepts are in `docs/design/icon-concepts/` (same green as the app, `#0e6b60`,
highlight `#7fe0cf`): A clock becomes list, B time done (clock whose hand is a check
mark), C monogram, D week bars, E timesheet. Recommendation given: B (clearest at
16 px), then A. After he chooses, make two or three refined variants, then build the
`.ico` and use it for window, taskbar and installer.

### 2. To check in the real window (owner)

- Window frame: dragging by the top bar, double-click to maximise, the snap-layout
  flyout on hovering maximise, maximised at full screen width (the sub-chat could only
  test on a narrow screen, in a sandbox instance).
- Mouse back / forward buttons (Electron `app-command`).
- For checks by a sub-chat: `TIMELEDGER_SANDBOX=<absolute folder>` runs a second
  development instance with its own lock and data folder (see
  `docs/features/data-storage.md`). Never start Electron without it.

### 3. Open question

- The uncredited total adds the days' rounded hours, so "50 min (0,84 h)" can look
  off by 0,01 h. Computing it from minutes would change the month panel, Insights and
  SAP check figures (SAP also sums per day). Left as it is unless the owner minds.

## Later (the owner said "later")

- Carry the green theme further through the whole app (after the icon).
- Core-time hint: a tolerance of a few minutes, if the hint for tiny gaps annoys him.
- Installer and packaging (`npm run dist`).
- Check the GFOS paste format against the real website; fine-tune the SAP copy format.
- Functions that only exist in the real window are untested by any tester: data
  folder, backups, the Excel file dialog, reading a backup file, save on close.
