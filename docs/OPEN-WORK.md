# Open work - for the planning chat

This file is the hand-over between planning chats. It lists what the owner has asked
for and what is still open, in the order to do it. **Implementing sub-chats do not
need it** - it is for the chat that plans, briefs and reviews. Keep it current: remove
an item when it is committed, add what the owner asks for.

Last updated: 2026-11-14.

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

**Agreed order (2026-11-14):** the owner asked to start with item 4, then the rest
of the queue. Packages, one sub-chat each:

1. 4a monthly flextime payout + "Wochensumme" warning (items 4.3, 4.6) - done 2026-11-14; the check now offers "Als Startwert
   übernehmen" for the flextime balance
2. 4b vacation year start (4.4) - done 2026-11-14; the check now offers
   "Übertrag anpassen" for the remaining vacation
3. 4c small things: break window default, kind-only differences, `Ist.o.pRZ`
   (4.2, 4.5, 4.7) - done 2026-11-14 (factory default only; the owner changes
   his stored break window himself in Settings > Zeitregeln)
4. With the owner in the real app: payout start, flextime start value, vacation
   year date (he enters his personal dates himself)
   Done by the owner on 2026-11-14 (all fine). From here he said: work through
   all packages without asking for confirmation in between.
5. 1a project colours + vacation / sick as an interval kind (1.1, 1.2) - done 2026-11-14
6. 1b calmer whole-day switch, week line, day result, uncredited list (1.3-1.6) -
   done 2026-11-14. Open rule question: the uncredited total adds the days'
   rounded hours, so "50 min (0,84 h)" can look off by 0,01 h; computing it
   from minutes would change month panel / Insights / SAP check figures.
7. 2 SAP Booking and navigation (all of item 2) - done 2026-11-14. The mouse
   back / forward buttons in the real window (Electron `app-command`) are
   untested: the owner should try them.
8. 3 window frame, then the app icon once the owner has chosen

Owner's answer on the payout (2026-11-14): always 10 h every month in his
arrangement, a month may have been forgotten by SAP; the amount can change, so
the setting is a list of "from month" rows. His statement shows a transfer at
every month end from April to September and none for October (printed
12 November; possibly not booked yet).

### 1. Timesheet polish 2

1. **Project colours chosen by the owner.** A project's colour defaults to its
   category's colour; the project dialog lets him pick another colour from the palette.
   That colour is used everywhere on the Timesheet (dot before the name, split bar,
   month panel). This replaces the creation-order rule in
   `src/shared/stats/projectColors.ts`. Needs an optional colour on the project
   (old data without it keeps loading).
2. **Vacation and sick as a kind of clock interval.** The kind dropdown of a clock-time
   line offers Urlaub and Krank besides Büro, Homeoffice, Arztbesuch, Zeitausgleich, so
   part of a day can be entered as "12:00-16:15 Urlaub". Vacation time counts against
   the vacation account like a partial vacation does today. The one-click "enter the
   missing hours as vacation" stays as a shortcut. The SAP statement check should map
   the label "Urlaub" on a stamping to this kind.
3. **Calmer switch to a whole-day absence.** When a day with clock times is switched to
   Urlaub / Krank / Zeitausgleich, no modal: show the notice inside the panel with two
   short buttons ("Zeiten löschen", "Abbrechen") and one line that points to item 2 for
   part of a day. The long red button that overflows the dialog disappears with it.
4. **Collapsed week line without labels:** only the numbers ("40,57 h  +2,07  70 %"),
   each with a tooltip. The expanded week keeps its row labels.
5. **Day result block as a calculation:** stamped time, cut time and break in hours and
   minutes ("11 h 10 min", "- 13 min", "- 30 min"), then **Ist** as a decimal with a
   small grey "laut Regeln angerechnet" below it. The separate line "Laut Regeln
   angerechnet" goes away (it duplicates Ist). The clock-like notation "11:10" for a
   duration is not used any more.
6. **Uncredited-time list:** minutes per day ("13 min"); the total in both notations.

### 2. SAP Booking and navigation

1. Show the share on projects as a percentage ("93 % auf Projekten").
2. Top figures: "Bereits gebucht" and "Jetzt zu buchen" only appear when something in
   the period is already booked; otherwise "Auf Projekten" alone (they are equal then).
3. Coming back from the Timesheet, the Booking screen looks as it was left: the same
   rows expanded, the same scroll position.
4. Back and forward like a browser across the screens: mouse back/forward buttons and
   Alt+Left / Alt+Right; plus a visible "Zurück zur SAP-Buchung" when the Timesheet was
   reached through a link from Booking.
5. Projects dialog: replace the word "optional" at the receiver field by a hint that it
   can be added later and that SAP cannot book the hours without it. (The warnings for
   a missing receiver already exist: triangle in the Projects list, banner and "fehlt"
   on SAP Booking, note in the "mark as booked" confirmation.)

### 3. Window frame and app icon

1. Remove the native Windows title bar; minimise / maximise / close sit at the right of
   the app's own top bar; the Flextime and Vacation chips move left. Prefer the native
   window controls overlay (Electron `titleBarOverlay`) over hand-drawn buttons, so
   snapping and double-click-to-maximise keep working; the overlay colours follow the
   theme. The top bar becomes the drag area.
2. This can only be checked in the real window. The sub-chat may start Electron only
   with a separate throw-away data folder, never with `.dev-data`; otherwise the owner
   checks it himself.
3. **App icon.** Five concepts are in `docs/design/icon-concepts/` (same green as the
   app, `#0e6b60`, highlight `#7fe0cf`): A clock becomes list, B time done (clock whose
   hand is a check mark), C monogram, D week bars, E timesheet. The owner has not chosen
   yet. Recommendation given: B (clearest at 16 px), then A. After he chooses, make two
   or three refined variants, then build the `.ico` and use it for window, taskbar and
   installer.

### 4. What the first run of the real SAP statement showed (2026-11-14)

The planning chat ran the owner's real statement (seven months) against a copy of his
real data with a temporary test (deleted again; never do this in a sub-chat). The
parser read the real file without problems. Results, as rules without private figures:

1. **The time rules are right.** The credited time agreed on all but a handful of the
   ~150 days; the differing days are real data differences (a doctor's visit missing in
   the app, a day that is vacation in the app but work in SAP), which the new tab shows.
   SAP's core-time violations equal the app's core-time gaps to the minute.
2. **Break window:** 11:00-14:00 and 11:30-13:30 give identical results for his data,
   so the data cannot decide. The owner says 11:30-13:30. To do: change the default to
   11:30-13:30 and offer to change his stored setting.
3. **Flextime balance is far off** because SAP books a transfer of -10,00 h
   ("Umbuchung: GLZ-Saldo") in most months that the app does not know, and because the
   start balance taken from the old workbook does not fit the start date. The tab
   offers each transfer as a flextime correction. **Owner's answer:** this is his
   overtime arrangement - every month 10 h are taken from the flextime account and paid
   out. It differs per employee, so it must be a setting. To do: in Settings > Gleitzeit
   a "monthly payout" (hours per month, valid from a date, off by default) that the
   balance calculation books at each month end; the statement check then matches SAP's
   transfers against it instead of offering each one as a correction (a transfer that
   deviates from the setting is still shown). Then help him set the start balance and
   start date so the app's balance equals SAP's at a period start.
4. **Vacation works differently from the app's model:** SAP grants the new yearly
   entitlement in September (the remaining vacation jumps up by the yearly entitlement
   there), not on 1 January, and his carry-over into 2026 is higher than the app has.
   **Owner's answer:** his vacation year starts in early September, on the anniversary
   of his entry date, and that differs per employee, so it must be a setting too. To
   do: in Settings > Urlaub a "vacation year starts on <day and month>" (default
   1 January) that decides when the yearly entitlement is granted and how carry-over
   is keyed; migrate the stored carry-over sensibly; let the statement check offer the
   correct start value. He enters the exact date himself - do not write personal dates
   into the repo.
5. **Kinds of intervals:** many days differ only because SAP says "Homeoffice" where
   the app says office (the old workbook had no kinds). "Alle Zeiten aus SAP
   übernehmen" fixes that; consider a quieter treatment for kind-only differences.
6. **False parser warning:** a "Wochensumme" whose flextime sum includes a transfer
   dated on a weekend (no day line) is reported as a mismatch. Take transfers into
   account before warning.
7. **`Ist.o.pRZ`** turned out to be the credited time without the frame cut: on a day
   that starts before the frame, `Ist.o.pRZ` minus `Ist.Z.` is the cut time. It could
   be shown next to the app's uncredited time.

## Later (the owner said "later")

- Carry the green theme further through the whole app (after the icon).
- Core-time hint: a tolerance of a few minutes, if the hint for tiny gaps annoys him.
- Installer and packaging (`npm run dist`).
- Check the GFOS paste format against the real website; fine-tune the SAP copy format.
- Functions that only exist in the real window are untested by any tester: data
  folder, backups, the Excel file dialog, reading a backup file, save on close.
