# Open work - for the planning chat

This file is the hand-over between planning chats. It lists what the owner has asked
for and what is still open, in the order to do it. **Implementing sub-chats do not
need it** - it is for the chat that plans, briefs and reviews. Keep it current: remove
an item when it is committed, add what the owner asks for.

Last updated: 2026-11-23.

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

### 1. App icon - done 2026-11-17

The owner chose A9 (`docs/design/icon-a-variants/`); it is built into window,
taskbar, installer, sidebar and preview tab (`docs/DESIGN.md` "App icon"). Not yet
seen: the icon on the installer / exe (needs `npm run dist`, see "Later").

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

### 4. Updates and releases - working since 2026-11-23

Built like the owner's Drafting Tool; how to release: `docs/RELEASING.md`. GitHub is
set up (private `RoboDave21/timeledger-releases`, secrets `TIMELEDGER_RELEASES_WRITE`
/ `TIMELEDGER_RELEASES_READ`; the push key now has the workflow permission). The owner
runs the installed app (0.3.0). Its data folder is the default
`%APPDATA%\TimeLedger\data` (no `config.json` pointer); `Documents\TimeLedger` is an
older, unused copy. The desktop test shortcut keeps its own copy in `.dev-data`.
Verified in the installed app: the check and automatic **installer** updates
(0.2.2 -> 0.2.3, 0.2.3 -> 0.3.0). Committed 2026-11-24, not yet released: **every
release carries the installer and is "latest"**; the app compares its program
fingerprint (`out/installer-hash.txt`) with the newest release's and downloads the
installer only when it differs, otherwise only screen files (`needsHash`). 0.3.x
copies take the next installer once. Watch at the first such release: `update.log`
`start: program 0.4.x (fingerprint ...)` (not "unknown") and the `installer: ...`
decision line. **Not yet seen in the
installed app: a small screen-files-only update** - watch the next release that only
changes the UI (`update.log` in `%APPDATA%\TimeLedger`). A release only when the owner
says so.

### 5. Data from 2023-2026 for people without the old Excel (owner will send it)

The owner will send, for 2023-2026: GFOS hours copied with Ctrl+A / Ctrl+V into a
text file, a Markdown file and an Excel file (so we see what GFOS really gives out,
we have no access to it); SAP credited / recorded hours (2026 we have already); and the
hours he booked to projects. Goal: anyone who never used the old Excel workbook can
start TimeLedger from these sources. He will also send two text files with all offer
("Angebot") and execution ("Ausführung") projects to include in TimeLedger.
**Company data:** these files go to `private/` (git-ignored) only. Real project names
and PSP elements must never land in tracked files, tests or demo data - "include in
TimeLedger" means an import into the user's data folder (e.g. a project-list import),
not a list in the code. Wait for the files before planning.

First samples (2026-11-23, `private/stunden_GFOS_SAP/`, one month each):
- **GFOS:** `.txt` and `.md` are byte-identical (tab-separated lines: date, ..., line
  no., from, to, name, weekday, note such as "Homeoffice"); the `.xlsx` loses leading
  zeros and turns times into dates - use the text. The existing GFOS paste parser
  already reads the `.txt` completely (only a stray "ui-button" line is skipped).
  GFOS has **stampings only**: days without stampings (vacation, sick, flextime day)
  carry no absence kind - that has to come from the SAP time statements.
- **SAP booked hours** (`.TXT`; the `.XLS` is the same tab text with another
  extension): one line per PSP element with **the month's total hours** (unit `H`,
  older `STD`, German decimal comma), personnel number, a free booking text and an
  EUR amount (not needed). No days or weeks, no project names - names come from the
  owner's project lists, matched by PSP element. The month is only in the file name
  and the free text, so an import must let the user confirm the month.
- Asked the owner: can GFOS show a whole year at once; can SAP give the bookings per
  day (a CATS time sheet report) instead of month totals; are the project lists coming.

Owner's answers (2026-11-23):
- Text files for both (GFOS `.txt`, SAP `.TXT`).
- He books only per month, so month totals are all there is: **spread them over the
  month's weeks** ("gleichmäßig auf die Wochen"). Others book per week: the import
  must ask **month + year or calendar week + year** every time.
- Project lists for AG (offer) and AF (execution) projects will come. AF elements have
  sub-positions in SAP that show the department (formerly design / "Konstruktion", now
  plant design / "Anlagendesign"): the endings stay the same, only the first 6 digits
  before the first dot change. He meant to attach a screenshot - it did not arrive.
- **Import screen split** wanted: "fill the ledger" (GFOS stampings, SAP bookings,
  project lists, old Excel) is a different thing from "check" (SAP time statement:
  compare SAP with GFOS / TimeLedger, too much / too little, vacation, sick).
- Started: SAP check fix "take a whole-day absence from SAP" (one click and bulk).

Project lists arrived (2026-11-23): `private/projektlisten/` (AG and AF lists, UTF-16
LE text with BOM, CRLF; and the SAP structure screenshot of an AF project). Format
(described with made-up values - never copy real lines into tracked files):
- AG list: `AG<6 digits>_<3 digits>_<name>` -> PSP `AG<6 digits>.<3 digits>`; about
  760 lines in blocks per year, blank lines between. Odd lines: a space instead of
  the underscore (most of them), double spaces, a number written as `0xx` / `XXX`
  (no PSP possible), 8 numbers used twice (same or different names), "- Kopie".
- AF list: `AF<6 digits>_<name>`, about 236 lines, all clean.
- AF structure in SAP: `<AF>.3` costs, `<AF>.3.00` overall, `.3.00.05` design
  ("Konstruktion") with `.01`-`.04` below, `.3.00.07` plant design ("Anlagendesign")
  and more. The owner books on such sub-positions; the ending is the same for all his
  AF projects.
- Owner's existing projects use AG, **MAG**, EN, MEN and AF codes. **MAG = the same
  offer as AG**: old projects got an "M" in front at a changeover, new ones run
  without. Match numbers with and without the leading M; keep the code SAP uses now
  (the one in the bookings / the existing project).

Owner's decisions (2026-11-23):
- **Sub-positions for AF projects:** an AF project gets sub-positions; when assigning
  hours he picks the sub-position. Settings get an entry where each user names his
  **default sub-positions** with their number endings; every new AF project gets
  them, and in Projects he can add more per project. AG projects only have the top
  level (e.g. `AG302027.040`). This changes the data model (assignments refer to a
  sub-position) - sketch first.
- **Import all ~1000 projects, mostly archived:** active only what he already has or
  what gets booked; the rest archived but findable by search.
- **Spreading a month's SAP hours over its weeks:** in proportion to each week
  part's **worked hours (Ist)** in that month, so every project's share stays about
  the same percentage in every week (a short week gets less). **No hours may get
  lost in rounding:** every project's week parts must add up exactly to its SAP
  total (largest-remainder rounding in Hc). Week bookings: the hours go to that week.

Sketches approved (2026-11-23, `docs/design/import-and-subpositions/`) with these
answers:
- Sidebar: "Import" (GFOS, SAP-Buchungen, Projektliste, altes Excel) and a new
  "Prüfen" (SAP time statement) - the name "Prüfen" is fine.
- MAG vs AG: the spelling in the **newest SAP bookings file** wins (SAP accepts it).
- List lines without a real number (`0xx`, `XXX`): skipped.
- Hours already on projects in the imported month/week that differ from SAP: **SAP
  wins** - default "Durch SAP ersetzen" (owner: "then the app should take the hours
  from SAP").
- Imported SAP hours are marked "booked in SAP" (ticked by default).
- Existing AF projects that hold the full receiver with its ending (4 in his data):
  convert automatically into project + sub-position, keeping all hours.
- "Projekt hinzufügen" search also finds archived projects; picking one makes it
  active.
- The lists are UTF-16 on purpose (umlauts) - the import must read UTF-16 and UTF-8.

Packages (b) AF sub-positions, (c) Import / Prüfen + project list import and
(d) SAP bookings import are **released in 0.3.0 (2026-11-23)** and installed by the
owner. The format-2 conversion ran on his data: the 4 full AF receivers became 3
projects with 4 sub-positions, backup `before-format-2_2026-11-23_170617` exists.
**0.3.1 (2026-11-23, installer release)**: Settings > Sub-positions reworked after the
owner's complaint (one prefix field, hidden M rule): one block per **project kind**,
each with several receiver beginnings (chips, e.g. AF, MAF; EN, MEN) and its own
default sub-positions; the 0.3.0 shape is converted on load (prefix -> prefix + M
prefix). His settings had no sub-position entry yet, so he starts with "AF, MAF" and
no defaults. Not yet confirmed that 0.3.1 arrived. Open point (not asked for yet):
the SAP bookings import puts a *new* project with sub-positions into the category
"Ausführung" - wrong for an EN project; offered to the owner.
Checked with
his real files read-only: the lists give 954 new / 30 existing / 3 skipped; the SAP
files parse to the right totals and periods. After the release he should: rename
the converted sub-positions, set his default sub-positions in Settings, import the
lists, then GFOS / SAP statements / SAP bookings for 2023-2026.
Not tested by anyone: the real Electron file dialogs of both new imports.

### 6. Old years from SAP time statements (owner asked 2026-11-25, not planned yet)

The owner put three folders into `private/`: `SAP_Zeitnachweis/` (monthly time
statements 10/2017 - 10/2026, a few months missing, one file with several months),
`GFOS_Stunden/` (one paste, about the last 12 months - GFOS goes back no further),
`SAP_gebuchte_Stunden/` (booked hours, only a few months of 2026). For old years
only the SAP statements exist, and they **hold the stampings**, so they can fill the
ledger. Findings from running the existing parser read-only (counts only):
- Files up to 10/2025 write the period as `01.10.2025 - 31.10.2025` (with a dash);
  the parser expects no dash and reads **no period at all** from them. With the dash
  accepted, all months parse.
- Up to about 03/2019 an older column layout (`Rahmz`, no `Ist.o.pRZ`, no `KuStd.`):
  the column mapping must be checked; no frame-cut value there.
- **Short-time work 2020** ("Kurzarbeit"): target stays 8,50 / 4,50; such days are
  printed as `<weekday> MA nicht anwesend`, credited 0 and the target taken off
  flextime (like a flextime day). The parser takes every "... nicht anwesend" for a
  public holiday - wrong for these. A `KUA Kurzarbeit 1,00` line (01.04.2020 -
  31.12.9999) under transfers is not an hours transfer. A `KUA STD.` total exists.
- Flextime balance jumps between months (end of one month != start of the next):
  monthly payouts in later years, a reset to 40,00 h in some Aprils.
- Unknown labels: business trip (`Dienstreis`, `DR`), `Passive RZ`, `Seminar/Ku...`;
  a few unreadable lines / week-sum mismatches in some months.
Done 2026-11-25: drag & drop on Import / Prüfen and the source of a taken-over value
("Aus SAP-Zeitnachweis übernommen"); the parser reads all old statements
(`npm run analyze:sap`, docs/features/sap-history-analysis.md). Analysis run on his
real files (planning chat only; aggregates): every month 10/2017 - 10/2026 reads
except 3 missing months; **TimeLedger's current rules give SAP's credited time on
about 99.5 % of ~2,060 stamped days in every year** - no sign of stricter earlier
rules; the few differences are single days (SAP did not cut after 19:00 on 3 days,
break / frame-start on a handful). Flextime: many month boundaries drop by a payout
that SAP does **not** list as a transfer (amounts changed over the years), resets to
40 h at the start of April in some years (not every year), small recalculations, and
the gaps after months printed with provisional days. Vacation: the new entitlement
arrives every September, with different amounts in some years. Short-time work: 7
days in 2020, all taken from flextime. Business trip / passive travel / training on
about 30 days in total.
Owner's questions: what happens with time SAP credits beyond the rules (after
19:00) - should land on flextime, visible and editable like the break deduction;
importing only SAP statements should still show every rule difference (breaks,
before 06:45 / after 19:00, maybe stricter rules in earlier years) and whether
flextime and vacation were booked correctly over months and years; short-time work.

## Later (the owner said "later")

- Carry the green theme further through the whole app (after the icon).
- Core-time hint: a tolerance of a few minutes, if the hint for tiny gaps annoys him.
- Installer and packaging (`npm run dist`).
- Check the GFOS paste format against the real website; fine-tune the SAP copy format.
- Functions that only exist in the real window are untested by any tester: data
  folder, backups, the Excel file dialog, reading a backup file, save on close.
