# Project list import

The owner keeps text lists of all offer ("Angebot", AG) and execution ("Ausführung",
AF) projects - about 1000 lines. Import > **Project list** ("Projektliste") reads them
and adds the projects he does not have yet, **archived**, so they are found by search
(Projects, "Add project" in the Timesheet) without crowding the active lists. A
project he already has **without a name** (only its receiver, e.g. from the SAP
bookings import) gets the list's name; projects he already has with a name are never
changed. Decisions: `docs/history/import.md`.

## In plain language

1. **Choose files...** ("Dateien auswählen...") opens a file dialog; several files at
   once (e.g. the AG and the AF list); the files can also be **dropped onto the card**
   (drag and drop, `.txt` / `.xls`, see `sap-statement-check.md` "Drag and drop").
   **Paste text instead** ("Stattdessen Text
   einfügen") opens a text field for the lines and **Show preview**.
2. The preview (sketch `docs/design/import-and-subpositions/s2-projectlist.png`):
   - **In the files:** "995 projects recognised", per file "AG.txt: 759 · AF.txt: 236".
   - **New:** "978 projects - created as archived", where to find them, one
     category picker per kind that gets new projects ("Category for AG" / "for AF"),
     and per list of Settings > Sub-positions with entries that gets new projects the
     question "Sollen die 23 neuen AF-Projekte diese Unterpositionen bekommen:
     Konstruktion, Anlagendesign?" with **Ja** / **Nein**, nothing preselected
     (`ProjectListSubQuestions.tsx`). Until each is answered **Take over** stays off
     and the footer says "Wähle erst oben Ja oder Nein zu den Unterpositionen." A
     list without entries asks nothing (it says the projects are created without).
   - **Without a name** ("Ohne Namen"): "120 Projekte ohne Namen bekommen den Namen
     aus der Liste", "sonst ändert sich nichts (Empfänger, Kategorie, Status,
     Unterpositionen)", and **Projekte zeigen** with "MAG309901.012 bekommt den Namen
     Pump station" (first 100, then "... and n more"; `ProjectListNamed.tsx`).
   - **Already there:** "14 projects - stay as they are (name, receiver, category)" -
     the ones that already have a name,
     "of them 3 found with or without an "M" at the start", and **Show matches** with
     "AG309901.012 in the list is your MAG309901.012 Pump station".
   - **Small typos:** "41 lines with a space instead of "_" or double spaces - read
     correctly", **Show lines** lists them (line number, the line as written).
   - **Lines you should look at:** a table (file when there are several, line, the
     line as written, a badge with what happens and why): *skipped* ("no project
     number", "number incomplete", "number too long", "no name"), *not recognised*
     ("does not start with an AG or AF number"), *not created twice* ("same number as
     line 284") and *name goes into the notes* ("same number as line 344 "Shaft
     construction", another name"). The first 100 lines, then "Show all n".
   - Footer: "New projects are created as archived. Projects you already have stay as
     they are - only one without a name gets the name from the list." and **Take over
     n projects** ("n Projekte übernehmen"); with only names "n Namen übernehmen",
     with both just "Übernehmen" (the lines above say what); "Nothing to take over"
     when nothing is new and nothing gets a name.
3. Taking over is **one undo step** (new projects and names together); a toast with
   "Undo" confirms it ("3 Projekte übernommen · 120 Projekte haben ihren Namen
   bekommen"), and a note above the entry says "978 projects taken over, archived. In
   Projects, find them with the search or the filter "Archived"" and / or "120
   Projekte ohne Namen haben den Namen aus der Liste bekommen." with **Open
   Projects** (gone after undo, back after redo, until dismissed). **Choose other files** / **Cancel** leave the preview.
   **Dateien hinzufügen…** reads more lists into the preview; with two or more lists
   each one is shown in "Dateien (n)" with an X that removes it from the preview (the
   categories stay; `import-problems.md`).

## The line format

- **Offer:** `AG<6 digits>_<3 digits>_<name>` -> receiver `AG<6 digits>.<3 digits>`,
  e.g. `AG100100_010_Pump station` -> `AG100100.010`.
- **Execution:** `AF<6 digits>_<name>` -> receiver `AF<6 digits>`.
- The kind comes from each line's prefix (a file may mix them); an `M` in front
  (`MAG...`, `MAF...`) is kept as written. Case of the prefix is ignored.
- **Tolerated (read correctly, counted as small typos):** a space or a dot instead of
  an `_`, a space before or after an `_`, double spaces, a lower-case prefix. Names
  are tidied (surrounding spaces removed, runs of spaces made one).
- **Skipped (listed):** a number with placeholders (`0xx`, `XXX`, `3099XX`), a number
  too short (`AG3099_08_...`, an offer without its 3-digit part) or too long, a line
  without a name. A non-empty line that does not start with an AG / AF number
  (a heading such as "Offers 2024") is *not recognised*. Blank lines are ignored.
- **Files:** UTF-16 with byte order mark (what Notepad saves as "Unicode", for
  umlauts), UTF-8 with or without byte order mark, otherwise Windows-1252
  (`decodeTextBytes` in `@shared/importers`). CRLF or LF.

## What happens to a number

- **Seen before in the lists** (this or another file): nothing is created twice. With
  the same name (case, spaces and a trailing "- Kopie" / "- Copy" ignored) the line is
  just listed. With another name the project gets the first name and the other names
  go into its notes ("Also in the project list as: ..." in the UI language). The same
  for a project without a name that gets the first name (the note is added below
  notes it already has). When the first line matched a project the user already has
  with a name, that project stays untouched.
- **Already in TimeLedger:** matched by the number with and without a leading "M"
  (`MAG100100.010` = `AG100100.010`, likewise MAF / AF and MEN / EN; spaces and case ignored). An AF project with
  sub-positions holds only its project number as receiver, so it matches too. The
  existing project keeps its name, receiver, status, colour and category - and its
  spellings in SAP (`Project.spellings`, projects.md): the list never changes them.
- **Already in TimeLedger without a name** (only its receiver, `isUnnamed`): it gets
  the list's name (`plan.named`), nothing else changes - receiver (also an "M"),
  category, status, colour, sub-positions stay. Applied in the same data change as
  the new projects, also when nothing is new; checked again when applied, so a name
  is never overwritten. **Not the other way round:** a project with only a name
  never gets a receiver from the list by matching names - names are not unique, a
  wrong match would book hours to a wrong receiver (the owner's decision).
- **New:** a project with the list's receiver and name, **archived**, in the category
  picked for its kind. Projects whose receiver belongs to a list of Settings >
  Sub-positions (by default "AF", "MAF") get a copy of that list's entries only when
  the user answered **Ja** for it (`subPositionAnswers`, `subPositionQuestions` /
  `allAnswered` in `logic/projectListModel.ts`); **Nein** creates them without
  (Settings can still give them the list later: "Alle anlegen").
- **Category preselection** (`suggestedCategory`): the category most of the user's
  projects of that kind are in (by number, with or without "M"); otherwise the
  built-in Offers / Execution category (also when renamed); otherwise one named like
  "Angebot"/"Offer" or "Ausführung"/"Execution"; otherwise the first. A deleted
  built-in category that is picked is created again.

## Speed

About 1000 lines: reading and the preview take a few milliseconds, taking over about
0.1 s (measured in the browser preview's production build). The Projects screen draws
at most 50 rows per category group until "Show all" (see `docs/features/projects.md`),
so "Archived" / "All" with ~1000 archived projects stays quick.

## Code

- Pure logic (`src/shared/importers/`): `decodeText.ts` (`decodeTextBytes`),
  `projectList/parse.ts` (`parseProjectList`), `projectList/plan.ts`
  (`planProjectListImport`, `matchKey`), `projectList/apply.ts` (`projectsFromPlan`,
  `applyProjectListPlan`, `suggestedCategory`), `projectList/types.ts`; tests
  `projectList/parse.test.ts` (lines, decoding), `projectList/plan.test.ts` (matching,
  duplicates, apply, AF defaults, categories, 1000 lines), `projectList/named.test.ts`
  (projects without a name get the list's name).
- Files: IPC `pickTextFiles` (`src/shared/ipc.ts`; main `src/main/ipc/textFileHandlers.ts`
  reads and decodes, max 20 MB per file; the browser preview uses the browser's file
  picker, `browserFiles.ts`). Nothing is stored.
- Data action: `importProjectLists` (`src/renderer/data/actions/projectListActions.ts`,
  undo label `importProjectList`; returns the ids created and named).
- UI: `src/renderer/features/importer/projectList/` (`ProjectListFlow`, `…Entry`,
  `…Preview`, `…Summary`, `…New`, `…Named`, `…Problems`, `ListToggle` (show / hide a
  list, "... and n more")), state `state/projectListUi.ts`,
  commands `useProjectListCommands.ts`, problem rows `logic/projectListModel.ts`
  (+ `projectListLogic.test.ts`). Texts: `i18n/*/projectList.ts`.
