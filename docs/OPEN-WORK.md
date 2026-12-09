# Open work - for the planning chat

This file is the hand-over between planning chats. It lists what the owner has asked
for and what is still open, in the order to do it. **Implementing sub-chats do not
need it** - it is for the chat that plans, briefs and reviews. Keep it current: remove
an item when it is committed, add what the owner asks for.

Last updated: 2026-11-26.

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
(0.2.2 -> 0.2.3, 0.2.3 -> 0.3.0). **0.4.0 released 2026-11-25** (first with the
new rule; also old years from SAP statements, drop files) - **confirmed at home**:
installer update 0.3.1 -> 0.4.0, then `start: program 0.4.0 (fingerprint ...)` and
`installer: the program part is the same ...: no installer download`. **Work PC:**
the check works, but the company network resets the installer download
(`net::ERR_CONNECTION_RESET` within half a second, every try; a browser download
arrived damaged - NSIS integrity error). Not a TimeLedger bug; the owner asks IT.
Do not build ways around the company's filter. Whether the small screen-files zip
gets through there is unknown. **Every
release carries the installer and is "latest"**; the app compares its program
fingerprint (`out/installer-hash.txt`) with the newest release's and downloads the
installer only when it differs, otherwise only screen files (`needsHash`). 0.3.x
copies take the next installer once. Watch at the first such release: `update.log`
`start: program 0.4.x (fingerprint ...)` (not "unknown") and the `installer: ...`
decision line. **Not yet seen in the
installed app: a small screen-files-only update.** **0.4.1 released 2026-11-25**
(layout for large screens, CSS only): its `installer-hash.txt` equals 0.4.0's
(`ac111a7d39f9`), so a 0.4.0 install should take only `TimeLedger-Screen-0.4.1.zip`
- the first real screen-files-only update. Ask the owner for `update.log` (in
`%APPDATA%\TimeLedger`): expect "no installer download" and the screen files 0.4.1
line. **0.5.0 released 2026-11-26** (change round 8): program part changed, so every
copy takes the installer; on the work PC the owner installs the exe by hand (he has a
way to bring it there - not ours to build). After that, the next screen-only release
shows whether the small zip gets through the company network. A release only when
the owner says so. **0.5.1 released 2026-11-26** (round 9; installer again because of the booking repair in main).
**0.5.2 released 2026-11-26** (round 10, R1 + R2): program part equals 0.5.1, so a 0.5.1 install should take only `TimeLedger-Screen-0.5.2.zip` - the first screen-only update to watch, at home and on the work PC (does the company network let the zip through?). Ask the owner for `update.log`: expect "no installer download" and the screen files 0.5.2 line.

**0.5.4 released 2026-11-27** (rounds 14 + 15: U1, V1, W1-W4): installer needed (W1, W3, W4 change main; Electron 45.5 with fuses incl. asar integrity - first release with them and with pinned actions, the build passed). Ask the owner whether the installed app starts and updates normally afterwards.

**0.5.3 released 2026-11-27** (rounds 11 + 12: S1, T1, T2): program part differs from 0.5.2 (T1 changed the statement reader in main), so installed copies download the installer; on the work PC the owner brings the exe in by his detour. Still worth asking for `update.log` from 0.5.2 (screen-only update) if he has it.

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
  level (e.g. `AG100940.001`). This changes the data model (assignments refer to a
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

### 6. Old years from SAP time statements - built 2026-11-25 (P1-P4), owner to try with real files

Sketches approved by the owner: `docs/design/old-years-import/` (index.html has the
decisions at the end). Background: the parser reads every statement 10/2017 - 10/2026
(`docs/features/sap-history-analysis.md`); TimeLedger's rules give SAP's credited time
on ~99.5 % of stamped days. Decisions (owner, 2026-11-25):
- **Import > SAP-Zeitnachweise** (tab next to GFOS): many files / a folder / drop;
  preview per year and month; one button, one undo step. Days already in TimeLedger
  are never overwritten, only compared; provisional days skipped; missing months named.
- **SAP is binding for the past**, visibly: where SAP credited differently than the
  rules, the day takes SAP's value (`workedOverrideSource: 'sapStatement'`) and shows
  a quiet "SAP" mark (grid, in place of cup / clock), the reason in plain words in the
  day panel ("SAP hat nach 19:00 nicht gestrichen: +0,40 h" + zurücksetzen), a line
  "Von SAP anders angerechnet" in the month panel and Insights (list of days), and the
  same reason sentence in Prüfen. Variant A everywhere.
- **Flextime**: start moves to the first statement (SAP's start balance); payouts go
  into Settings > monthly payout rows (+ months without payout); corrections with a
  reason only for "Zurücksetzen auf 40 h", recalculations and a missing month.
- **Vacation**: year starts 1 September; entitlement 192.50 h every year (5 x 38.5 h,
  checked in his files); one extra SAP credit becomes a vacation correction "laut SAP".
- **SAP's monthly balances are stored** (flextime start/end, remaining vacation) so
  **Prüfen > Gleitzeit und Urlaub** (new tab) can always show TimeLedger next to SAP
  over all years (chart + year/month table; vacation per vacation year).
- **New kinds**: interval kinds Dienstreise, Passive Reisezeit, Schulung - all count
  as normal work like office (frame time and break apply; SAP does the same). Whole
  day Schulung: the day's target counts as worked, hours stay in the rest (cost
  center) until he assigns them. Whole day Kurzarbeit: like a flextime day (nothing
  credited, flextime drops by the target). The rare whole days sit behind "Mehr".
  Insights counts business-trip / training / short-time days.
- Build note: SAP's "Ist.o.pRZ" leaves passive-travel stampings out (frame-cut
  comparison must treat them like credited absence stampings).

Packages (one visible sub-chat each, in this order): P1 new kinds; P2 SAP reasons and
mark; P3a import plan (shared logic, tests); P3b import screen and apply; P4 Prüfen >
Gleitzeit und Urlaub. Status is kept here.
Status: P1 done 2026-11-25 (new kinds; whole-day training stored as `absence.type 'training'`,
short-time work as `'shortTime'`). P2 done 2026-11-25 (SAP mark + reasons,
`src/shared/rules/creditReason.ts`; core-time hint stored as `workedOverrideCoreTimeHc`). P3a done 2026-11-25 (`src/shared/importers/sapImport/`,
`planSapImport` / `applySapImport`, new file `sapBalances.json`; days from the old flextime start on
are never filled - so a month added later is only compared). P3b done 2026-11-25
(tab Import > SAP-Zeitnachweise; not yet tried with real files in the real window).
P4 done 2026-11-25 (Prüfen > Gleitzeit und Urlaub, `src/shared/stats/balanceChain`). Next: the owner
tries statements first, then bookings, in the real window; fix what he finds.

### 7. SAP bookings of old years (owner asked 2026-11-25) - P5 done 2026-11-25

Built: week from "YYYY-MM_KWnn", two files of one period add up, compact list from 4
periods, one choice for all files, number-only projects (name or code), document number
on booking records (import fills it; typed on SAP Booking; history). Not yet tried with
the real files in the real window. Findings that led to it:

`private/SAP_gebuchte_Stunden/`: 126 booking files 2022-08 - 2026-10 (weekly "KWnn"
files until 2024-08, monthly after), file names `SAP_gebuchte_Stunden_2022-08_KW34_<Belegnr>.txt`,
plus a PDF listing all 287 SAP documents 2016-2026 (document no., period, dates, header
text - no hours). Read-only check with the existing parser (aggregates): all 800 lines
read, no unread lines, no corrections; 158 distinct receivers (AF, AG, EN, MAG, MAF, MEN).
Problems found:
- The file name "2022-08_KW34" makes the guess a **month** (August) although the file
  is a **week** (the booking text "KW34 August 2022" is right) - 99 files.
- 2-3 periods have **two files** (a second booking for the same week) - today refused
  ("two files on the same days"); they must add up.
- 126 files: the drop limit is 20 and the preview shows one block per file - needs a
  compact many-files view (one row per period) and one choice for all unknown receivers.
- Most receivers are unknown: the owner wants a project **with only a number** (name
  added later) and also only a name -> name or code required, not both; a nameless
  project shows its code everywhere.
- **Belegnummer** (document number, at the end of the file name): optional field on a
  booking record - filled by the import, typed by hand when marking as booked in SAP
  Booking, shown in the booking history.
- Weekly files need worked hours in TimeLedger to spread over the days of the week -
  import the SAP time statements (P3) first; without days the hours go by target.
- The PDF is not imported (no hours); maybe later to fill document numbers of months
  without a file.

### 8. Change round 2026-11-26 - all built (P1-P7), released as 0.5.0 (installer: P3 changed the program part - statement and Excel readers run in main; without P3 the fingerprint equalled 0.4.1)

- **P1** (done 2026-11-26): removed the day panel's "Copy times from previous working day";
  Insights "Hours over time" target line always on top of the bars; every screen keeps
  its position for the session when switching via the sidebar (links and Today still
  jump; an app start resets).
- **P2** (done 2026-11-26) Rest row with week-level hours. Owner chose (2026-11-26) **"the week covers
  the days"** - display only, storage unchanged: in the rest row the segment's
  week-level hours cover first the days without own project hours, then the other
  days' rests; each day shows only what is really open; the Whole week rest cell shows
  the segment's open rest (today it is empty). Example: Mon typed exactly, Tue-Fri via
  Whole week -> rest 0 everywhere; 30 of 32 h -> 0.5 per day, Whole week 2.
  **Split weeks:** rule stays (Whole week = this month's part; a calendar-week import
  spreads over both months by worked hours) but is shown directly: the Whole week head
  of a split week names its part ("Ganze Woche · 1.-4. Okt"), the SAP bookings preview
  says per calendar week how much goes to which month.
- **P3** (done 2026-11-26) Import errors: every importer / the check must say exactly what it could not
  read, why and where (file, line, value) instead of silently dropping days or hours;
  with several files a single file can be removed from the preview before applying.
- **P4** (sketch done 2026-11-26, `docs/design/kind-colours-and-insights/`). Owner's
  answers (given in the sketch chat): **A everywhere for 1-8** (kinds of work grey;
  sick / doctor rosé; whole day off = tinted column with its name; collapsed vacation
  week = blue band; "2 Tage Urlaub" label; Insights variant A = one "Verlauf" card, "Das
  Jahr in Tagen", explanations as ⓘ). Changes to Insights A: **no small absence
  squares under the Absence figure** (the year in days shows it); **drop the card
  "Größte Projekte"** and give the "Alle Projekte" table an hours bar in the project
  colour; "Nach Kategorie" and "Wochentage" share the width. The sketch shows this.
- **P5** (done 2026-11-26) build the colours (sketch part 1); **P6** (done 2026-11-26) build the Insights page (part 2).
- **P7** (done 2026-11-26) new wish: **swap the project of a row** in the week grid, hours stay (sketch
  part 3: click the project name / F2 / row menu "Projekt tauschen…", same project
  search, a line what moves, toast with undo, ask only when booked in SAP, merge when
  the target already has a row, split weeks this month's days only). Owner chose
  9A, 10A, 11A (in the sketch chat): click the name + row menu + F2; this week's row only; merge.

### 9. Change round 2026-11-26 b - all built (Q1-Q4), released as 0.5.1 (installer)

- **Q2 sketch** (done, owner chose 1A-7A; 5A with the PSP number all grey; see the sketch's test section 1.1 A for how labels shorten): booked state without a dot in every cell (a week label
  "In SAP gebucht", aware before changing a booked week), the project label of a week
  row (name + sub-position + PSP too long; a sub-position named by its number shows
  the number twice), Whole week and Total about equally wide.
- **Q1 SAP booking fixes** (done 2026-11-26; note: the repair runs in main normalize, so the next release needs the installer again): (a) a correction is
  picked by timestamp in `dependentCorrections` (`createdAt >=`), so after a second
  import with Replace (record A, correction C = -A, record B, C and B with the same
  `createdAt`) taking back B also removes C and leaves A -> the month stays booked;
  fix: a correction names the records it cancels (`corrects`), take-back shows other
  records of the same period and offers "all of this period". (b) No guard against
  re-importing the same period / document number; fix: recognise an earlier import
  ("schon importiert"), on Replace remove that record instead of writing a
  correction; a one-off repair of existing A + exact -A pairs. (c) SAP bookings
  import: a trash icon at the end of each overview row instead of the separate
  "Dateien" list. (d) Owner: the booking history list sorted by date descending,
  the newest booking on top (imported old years are marked at the same moment, so
  sort by the period, newest first, then by when it was marked).
- **Q3** (done 2026-11-26) styled dropdowns everywhere: app `Select` (`ui/Select/`), 13 fields; date fields still use the browser calendar.
- **Q4** (done 2026-11-26) built the sketch 1A-7A. Round 9 complete, released as 0.5.1 (installer: Q1 repair runs in main).
- Answered, the owner agreed to keep it (2026-11-26): a weekend with target but no
  entries does not lower flextime (rule: a past working day without any time data
  does not count, `noData`; shown dashed in "Das Jahr in Tagen").


### 10. Change round 2026-11-26 c - built (R1, R2), released as 0.5.2 (screen files only)

- **R1** (done 2026-11-26): "Passive Reisezeit" out of the kind drop-down; stored / imported
  `passiveTravel` stays (SAP check needs it) and is shown as "Dienstreise".
- **R2** (done 2026-11-26; main unchanged -> a screen-only update; not yet tried in the real window: the file picker and the backup before a delete) Settings > Daten "Deine Daten": per area (Projekte, Zeiten, SAP-Buchungen)
  export / import / delete, plus "Alles exportieren" (exists) and "Alles löschen".
  The Import page stays for external sources. Owner's decisions (2026-11-26):
  import = preview, default **add** (new added, same updated, nothing deleted), a tick
  "Vorher alles in diesem Bereich löschen" makes it a replace; delete = **automatic
  backup first + a question naming exactly what goes + Ctrl+Z**, "Alles löschen" also
  needs the word LÖSCHEN typed; deleting projects **also deletes the hours on them**
  (incl. Whole week and their SAP bookings), clock times / absences / notes stay -
  the question names the amounts; export = **one TimeLedger file per area**,
  re-importable (reading in Excel: the Insights CSV).


### 11. Change round 2026-11-27 - sub-positions understandable - built (S1), released as 0.5.3 (with T1: installer)

Owner (after a confusing explanation): "It must be intuitive and logical - anyone who
never used the software must understand it at once." Decisions:
- The word "Projektart" (kind) goes; no "Gruppe" either. Each block in Settings >
  Unterpositionen is "Unterpositionen für AF / MAF"; the button "Weitere Liste
  hinzufügen (z. B. für EN-Projekte)". His setup: one list for AF/MAF, one for EN/MEN
  (different sub-positions); AG projects have none. Categories are unrelated.
- Project list import asks "Sollen die neuen AF-Projekte diese Unterpositionen
  bekommen?" Ja / Nein, nothing preselected. SAP bookings import: new projects get
  only the endings booked (named from the list).
- Adding a sub-position to a list asks "Auch bei allen bestehenden AF-Projekten
  anlegen?" Bei allen / Nur für neue.
- Name repair: existing sub-positions with the same ending but no name (only the
  number) get the list's name on one click.
- Projects page filter "Unterpositionen ohne Namen" next to "Projekte ohne Namen".
- Removing / renaming in Settings never changes projects except through the repair.


### 12. Change round 2026-11-27 b - owner's new files (read-only check by the planning chat) - T1, T2 released as 0.5.3 (installer)

New files (company data, `private/` only): `private/SAP_Zeitnachweis/` (yearly reprints
`Stunden_<name>_YYYY.txt` 2016-2026 printed 2026-11-27, old monthly prints in `Archiv/`)
and `private/SAP_gebuchte_Stunden/` (264 files, 60 monthly + 204 weekly). Check scripts
(aggregates only): `private/tools/labels.mts`, `private/tools/bookings.mts`,
`npm run analyze:sap`. Findings:
- Yearly reprints parse fine (122 months, 98-99 % of days agree). **Holidays** are often
  printed with a short name only ("Neuj", "Hl.3", "Ostm", "Maif", "Himm", "Pfin",
  "Fron", "M.Hi", "Nat.", "Alle", "Ma.E", "1.We", "2.We", "Oste", "Hlga", "Silv") and
  SAP credits the target -> parsed as `other`, filled as `otherPaid`, and
  `planHolidays` **removes** the holiday from the list (target > 0, not `holiday`).
- **Remaining vacation** in late reprints is printed "0,00" for months before 2024-11
  (the old monthly prints have the real values); with both, the later print wins.
- Unknown whole-day labels: "Präsenz-/Z" (188 days, target credited), "Absond. Co",
  "Corona ohn", "Seminar/Ku", "Sonst. KV-" - become otherPaid without a hint, or skipped.
- 2020: 3 unreadable list lines (shown in the problem list since P3).
- Bookings: all 1,515 lines read, all periods / document numbers found; 4 periods with
  two files (supported); **2 overlaps** week vs month at the switch from weekly to
  monthly booking (KW 39/2021 into October 2021, KW 35/2024 into September 2024) -
  refused today.
- Austrian holidays (owner asked): 13 statutory (ARG), Karfreitag not general since
  2019, Landespatron not statutory, 8 Dec shops may open (trade exception only);
  24 / 31 Dec are normal working days by law, free by KV / company - his SAP credits
  both. The built-in list already adds 24 / 31 Dec as company days by default.
- **T1** (done 2026-11-27; checked again on the real files: all short holiday names recognised, vacation chain from the old prints complete; main changed -> installer) imports: recognise SAP's short holiday names and any no-stamp day on a listed
  holiday as holiday; never remove statutory holidays; vacation balance from the print
  that has it (a late reprint's 0,00 = unknown); "Seminar/Kurs" = training, the other
  labels otherPaid with SAP's label as the day's note; a week file and a month file
  that overlap at an edge: the week keeps its days, the month spreads over the rest.
- **T2** (done 2026-11-27) Settings > Feiertage: statutory vs "frei laut Firma / Kollektivvertrag"
  visible (switch for 24 / 31 Dec), one sentence why shops can be open, own days.

### 13. Independent AI review (owner asked 2026-11-27)

`docs/REVIEW-PROMPT.md`: setup (throw-away clone without remote, so no `private/`, no
`.dev-data/`, no push) and the prompt for other AI agents - numbers, imports, design,
security / privacy, read-only, report in `review/REPORT-*.md` of the clone. When a report
arrives: read it there, check each finding against the code before trusting it, collect
the questions for the owner, then plan packages as usual.

### 14. Change round 2026-11-27 c - project names, colours

- **U1** (done 2026-11-27, screen-only): Projects screen shows an empty name cell for projects without
  a name; filter "Ohne Namen" / "Ohne Empfänger"; the project list import fills EMPTY
  names of existing projects (a name is never overwritten; no receiver filled by name).
  Cause: the owner imported SAP bookings first, then the project list - names never
  arrived. Renderer / shared only (screen-only update).
- **V1** (done 2026-11-27, screen-only; spec `docs/design/colours-round2/SPEC.md`): colour convention got mixed up - in 2020
  Zeitausgleich and Kurzarbeit look the same. Wanted: every kind / label / whole day /
  holiday one distinct, sensible colour, the same on every screen (Timesheet labels =
  whole day; doctor = sick is fine; holidays as in the Timesheet also in Insights), and
  home-office days visible in Insights' "year in days" card (owner suggested hatching;
  asked for several proposals). Sketch chat works with the owner; spec goes to
  `docs/design/colours-round2/`.

### 15. Independent AI review 2026-11-27 - findings and planned rounds

Reports (outside the repo, not to be copied in): `Documents\TimeLedger-Pruefung\KI-1\review\REPORT-Codex-GPT-6.md`
and `KI-2\review\REPORT-antigravity-gemini-4-carbon-high.md` (reviewed 0.5.2). Their
reproduction tests (`review/*.test.ts`, 64 tests) were re-run by the planning chat and
confirm the behaviour. Both found the core numbers correct (Hc maths, calendar 1970-2100,
Easter, day rules, cross-screen totals, spreading, undo, no telemetry, Electron sandbox).
Real-file check: SAP statements never put "Mehrarbeit" on a line with a clock time (251
lines, all subheaders). A real offer code in this file was replaced by a fictitious one
(it stays in git history; the repo is private).

Planned packages, in this order (each one sub-chat, then review):
- **W1 Saving safely** (main -> installer): a failed save blocks closing (Retry / save
  rescue copy / close anyway) and the focused field is committed before closing; export
  and backups never from stale disk data while a save failed; backup before a full
  restore, the pre-delete backup only after confirming; moving the data folder checks
  the format and recognises every TimeLedger file before switching (no writes into a
  refused folder, no overwriting a projects-only folder); a backup is written to a temp
  folder and renamed when complete, startup backup recognises all documents; days /
  projects written before settings in one batch, fsync before rename; a missing / corrupt
  data-folder pointer warns instead of starting empty, the load-error screen can choose
  another folder; one validator for backup and area files (types, real dates, no
  negative hours, colours only `#hex`). Two PCs on one folder: depends on owner Q1.
- **W2 Numbers** (renderer / shared): GFOS paste onto a whole-day absence or a taken-over
  worked value shows the conflict and replaces it only when confirmed; identical GFOS
  stampings count once, a malformed clock-out is reported; a whole-day absence on a day
  with a taken-over worked value clears it (ask) and absence ranges skip such days;
  holidays exist for every year that has data (lookup falls back to the generated list);
  taking back a booking with several corrections never raises the booked total (one
  shared pool + invariant test); "several days" vacation preview uses the vacation year;
  adding sub-positions to a project with hours offers to move them; unknown-project
  hours listed in SAP Booking; a "changed after booking" weekend segment stays visible;
  period totals treat future days like the Timesheet. Vacation in days and the lunch
  break during a stamped absence: owner Q2 / Q3.
- **W3 Imports** (statement reader in main -> installer): SAP bookings - a file with no
  readable rows can never Replace, identical documents count once, Keep decides per
  document, a month next to an already stored week keeps the week's days, `*` subtotal
  lines and ambiguous "7.500" refused with a problem, same file names from different
  folders kept apart, files beyond 400 reported. Statements - only a late reprint's
  vacation 0,00 counts as unknown (no general "newer zero = missing"), a print without
  day table never wins, problems of months in two prints kept, page-2 sections, one bad
  day number does not reject the rest, UTF-16. Old years - an existing adjustment on the
  1st is not doubled, the vacation-year start is not changed silently. Check > Flextime
  and vacation shows when SAP's month end and next opening disagree instead of picking
  the closer one. Old Excel - same date twice, formula errors / uncached formulas
  reported. Area import - project match by id, else unique receiver + name, else ask.
  Afterwards the planning chat re-runs `private/tools/*.mts` on the real files.
- **W4 Hardening** (installer): `openExternal` https only, deny permission requests,
  stricter CSP, update downloader (relative redirect crash behind proxies, https only,
  size caps), zip caps and Windows device names, GitHub Actions pinned to SHAs, Electron
  45.5 + fuses, CSV export guards formula-looking text.
- **Status 2026-11-27:** V1, W1, W2, W3, W4 all built, reviewed and pushed (released
  as 0.5.4; the next release needs the installer: W1, W3 and W4 change main, W4 also
  Electron 45.5 + fuses). W3 re-checked on the real files (`private/tools/w3check.mts`):
  1,516 booking lines read, imported hours = sum of all lines, no new warnings; 111
  statements, flextime chain 131 months, none unclear. W1: every data folder and backup
  on the home PC passes the new data check (`private/tools/loadcheck.mts`); on load the
  check only warns. Left open from W3: Excel hours like 1.005 round to 1.00 (manual entry
  gives 1.01); the latest month in Check > Flextime still uses the old payout rule;
  text dates on the workbook's GFOS / Feiertage sheets are ignored. From W4: DevTools
  off in the packaged app and the refusal of foreign IPC callers checked by reading only.
- **Later / not planned:** signed update manifests (Ed25519; only useful with an offline
  key and a manual signing step - owner to decide), multi-file journaling beyond the
  write order, replacing exceljs, WPAD (Windows itself), spellcheck (local on Windows),
  doctor visits over 6 h.
- **V1 colours** (sketch round running) can be built between W1 and W2 (screen only).

Owner answers 2026-11-27: Q1 only one PC has the app open at a time; he may put the
data folder into OneDrive (W1: warn when a file changed on disk since it was read - a
lagging sync - instead of overwriting it). Q2 vacation is managed in hours only (any
amount, even 1 h): W2 drops the days conversion ("22,6 Tage") and shows hours. Q3 not
important (an imported SAP statement gives the credited hours anyway) - no change. Q4 no
EN project lists - no change. Order: V1, W1, W2, W3, W4, one after another without
waiting for the owner; releases only when he says so.

Owner questions (asked 2026-11-27): Q1 home and work PC - one shared data folder
(OneDrive / network) or separate, ever open at the same time? Q2 vacation days per year
and hours of a vacation day on Friday (the top bar shows 192,50 h as 22,6 days with
8,50 h per day). Q3 does SAP deduct the 30-minute break when an absence (doctor,
vacation) is stamped across 11:30-13:30 on a day over 6 h? Q4 are there project list
files for EN / MEN projects?

### 16. Owner feedback after 0.5.4 (2026-11-30)

- **X1 done** (Insights polish and SAP copy): "The year in days" draws a day worked only
  partly from home half green (diagonal, like a half-day absence); only whole home-office
  days are fully green. The "today" and hover rings sit inside the square. The grey rest
  in "Verlauf" is exactly as wide as the coloured bars (edge drawn inside,
  `charts/InsetBar.tsx`). "Copy for SAP" always gives SAP's seven columns in SAP order
  (Sendestelle, SL-ST-Art, Empfänger-PSP-Element, Menge gesamt, ME, Personalnummer,
  Text) - the project name is no longer copied (it shifted every column by one; the old
  workbook copies exactly these seven cells); a column switched off in Settings stays an
  empty cell. Not checked: the real paste into SAP (owner). Main changed
  (`main/storage/normalize.ts` drops "name" from stored copy columns), so the next
  release needs the installer.
- **0.5.5 released 2026-11-30** (X1; installer needed, all 6 assets present).
- **0.5.6 released 2026-11-30** (owner's colour change in X1: whole and partial
  home-office squares share one stronger green; screen files only for copies on 0.5.5).
- **X2 done:** the sidebar theme button flips light / dark on every click (icon = theme
  on screen; "system" stays in Settings). Dark-mode sketch round `docs/design/dark-mode/`;
  the owner refined it with the sub-chat to variant E: dark holiday grey lighter, office
  squares with a stronger edge, public holidays hatched in "The year in days" (light and
  dark; the Timesheet column stays plain grey), "Other absence" dark with a light edge,
  the rest in "Verlauf" a plain grey bar without a frame.
- **0.5.7 released 2026-11-30** (X2; screen files only for copies on 0.5.5 / 0.5.6).
- **0.5.8 released 2026-11-30** (holiday hatch as a whole-pixel tile, even 1 px lines;
  screen files only).
- **Verlauf sorted by size** (2026-11-30): every column on its own, largest category at
  the bottom, smallest on top (`logic/stackOrder.ts`). **0.5.9 released 2026-11-30**
  (screen files only).
- **0.5.10 released 2026-11-30** (Verlauf order held after switching periods: the hours
  chart is rebuilt when its number of layers changes; screen files only).
- **Colour swap** (2026-11-30): vacation a strong leaf green (own `vacation` tone),
  home office a pale quiet blue. **0.5.11 released 2026-11-30** (screen files only).
- **Timesheet kind select and project jump** (2026-11-30): colour marks for the places
  of work, Training no longer offered (old data still shows it), absences ordered
  flextime / vacation / doctor / sick, "Edit project" in the project row's menu.
  **0.5.12 released 2026-12-02** (screen files only).

### Round Y (owner, 2026-12-02) - one sub-chat after the other

1. **Y1 - day percentage** next to each day's "On projects" bar in the expanded week.
2. **Y2 - design sketches** (HTML, several variants with examples, owner picks):
   a) **Book a whole month** (today only per week: e.g. a month card below the weeks);
   b) **Manually credited hours** - credit time the rules do not count, by hand; a
      later SAP time statement that differs replaces the manual value;
   c) **AG / MAG spelling history** - today AG and MAG are merged into one project
      whose code follows the newest SAP file, so from when which spelling was booked
      is lost. Idea: one project with a dated list of codes ("MAG... until 03/2025,
      AG... since"), shown together in the project list.
3. **Y3+ - build** what the owner picks from Y2, one package each. Sketches:
   `docs/design/round-y/`. Owner's decisions (2026-12-02, "always your recommendation"):
   - **Y3 month booking:** 1b 2a 3a 4a - a month card below the weeks (collapsed like
     a week line, click opens) that only sums up and, when typed into, spreads the
     month total into each week's "Whole week" by the week's free rest; weeks
     already booked in SAP get nothing (the card says so). No new kind of hours.
   - **Y4 manual credit:** 1a 2a 3a 4a 5a - "Trotzdem anrechnen" on the rule's note
     (credits all of it), plus a small "Anderer Wert…" to credit less (owner asked:
     "only 20 of the 30 min"); also per row in the "Uncredited time" list; SAP that
     differs replaces it after one click in the SAP check; SAP equal = the day
     silently becomes the SAP value.
   - **Y5 AG/MAG history:** all recommendations (variant A, 1a-5a).
   Order: Y3, Y4, Y5, one after the other. **All built; 0.5.13 released 2026-12-02**
   (Y1, Y3, Y4, Y5; screen files only). Open: does SAP take the old spelling (AG) for an old month, or only
   the new one? Y5 assumes the old one. `ProjectFormDialog.tsx` is 266 lines: split
   it in a later tidy-up.

### Round Z (owner, 2026-12-02) - one sub-chat after the other

Owner's rule: **similar functions get the complete same behaviour everywhere** (e.g. the
month card's project rows have the same row menu as a week's).
1. **Z1 - Timesheet:** day bar + percentage laid out properly (room to the cell edges
   and to the number; the whole day cell stays clickable); below a window width the
   bar is hidden (the percentage stays); the month card's project rows get the week's
   row menu ("…"); a project row can be removed from a week and from the month card -
   at once when empty, after a warning when it holds hours.
2. **Z2 - Projects page:** the "Kategorien" button becomes a filter (show only offers /
   execution / development ...) plus "Kategorien bearbeiten…"; the switch "Projektnamen
   an den SAP-Buchungstext anhängen" leaves that dialog (moved to Settings > SAP
   booking, since the SAP import uses it to tell projects on one receiver apart).
3. **Z3 - Merge AG/MAG duplicates:** existing data holds pairs like AG100123 / MAG100123
   as two projects (marked "same name"). A clear hint with "Zusammenlegen": one project
   keeps name / category, takes all hours and bookings, and gets the spelling history
   from the dates of each one's hours. Undo possible.
**Z1-Z3 built; 0.5.14 released 2026-12-02** (screen files only). Small follow-ups: the sidebar
language menu still types "✓" into its label (could use the Menu's new `checked`);
"Clear row" does not warn about booked hours (Remove row does) - owner to decide;
`ProjectFormDialog.tsx` 279 lines and `DayHeadCell.tsx` 222 lines: split.

### Round AA (owner, 2026-12-02) - design refinement, one after the other

1. **AA1 - Timesheet:** the "Ganzer Monat" card must look, read and work exactly like
   a week card (same header lines Worked / Overtime / On projects with the same type
   sizes and spacing, the month column as wide as "Whole week", the Total / sum
   column back); the day's mini bar still too wide and too close to the column edge;
   "Clear row" warns about booked hours like "Remove row" (owner: yes).
   **AA1-AA3 built; 0.5.15 released 2026-12-03** (screen files only). The first build
   (2026-12-02) split its uploads over three draft releases during a GitHub Actions
   outage; the asset check stopped it before "latest". Fix that worked: delete every
   draft with the tag (`gh release delete v… -R RoboDave21/timeledger-releases --yes`,
   repeat until "release not found"), cancel a stuck run, then re-push the tag
   (`git push origin :refs/tags/v…` and `git push origin v…`).
   **2026-12-09:** EN / MEN now count as one project like AG / MAG (merge offer,
   import matching); pushed, not released. A **flaky test** showed "1 failed" in 2
   of about 17 full runs (busy machine) and could not be caught by name afterwards -
   if it shows again, note which test (probably a timing / timeout one).
2. **AA2 - Polish pass over the whole app:** nothing cut off (e.g. the "g" of
   "Angebote" in the category filter button), consistent spacing, nothing cramped -
   "refined, as if someone worked on it for a long time".

## Later (the owner said "later")

- Carry the green theme further through the whole app (after the icon).
- Core-time hint: a tolerance of a few minutes, if the hint for tiny gaps annoys him.
- Installer and packaging (`npm run dist`).
- Check the GFOS paste format against the real website; fine-tune the SAP copy format.
- Functions that only exist in the real window are untested by any tester: data
  folder, backups, the Excel file dialog, reading a backup file, save on close.
