# Settings

Everything the user can configure, one section at a time. Code:
`src/renderer/features/settings/`. Decisions: `docs/history/settings.md`.

## What the user sees

A section list on the left (a vertical tab list: Up / Down / Home / End), the chosen
section on the right. The chosen section is remembered while the app runs
(`state/settingsUi.ts`). Every field has a label and, where the meaning is not
obvious, a short hint below it. **Changes apply and save immediately** and each is one
undo step (Ctrl+Z); text fields save on Enter or when leaving the field (Escape
reverts), not per keystroke. Invalid input is marked red while typing and not saved;
when Enter or leaving the field refuses it, the old value comes back and a short note
below the field says why, with what is allowed: "Not saved. Enter hours from 0 to 24,
like 8, 8.5 or 8:30." (one shared approach for every hours, number, clock and required
text field in Settings: `explainRefusal` / `refusedReason`, `ui/Input/useRefusal.tsx`;
the note stays a few seconds or until the next keystroke).

1. **Profile** - first name, last name, personnel number, cost center ("the sending
   cost center in SAP"), activity type ("usually the same as the cost center"). The
   intro says these values appear in every line of the SAP booking table. When a field
   that ends up in SAP is empty (the names the booking text template uses, and the
   personnel number / cost center / activity type when their column is copied -
   `missingProfileFields` in `@shared/booking`), a quiet note at the top names them
   (`ProfileGapNote`). A personnel number with anything but digits gets the hint
   "SAP personnel numbers usually contain only digits - please check." instead of its
   normal hint; it is still saved.
2. **Working time** - target hours Monday to Sunday (`setTargetHcByWeekday`) and the
   weekly total. Changing a day changes every figure at once (targets, overtime,
   flextime balance in the top bar).
3. **Time rules** - three plain sentences on what the rules do, **Reset to defaults**
   (with confirm, undoable), and a **worked example** that follows the current values:
   "Monday 07:45 - 16:23 without a break → 8.13 h credited", with "8:38 clocked · 30
   min missing break deducted" below (`logic/workedExample.ts`, computed with the real
   `analyzeIntervals`; it uses the first weekday that has a break rule). Fields: frame
   time start and end (each with a **Limit** switch; off = no limit), minimum break per
   weekday in minutes (0 - 240), "Break applies after" in hours (0 - 16), and the break
   window. Then **Core time**: a hint that it is information only (a quiet mark in the
   Timesheet, nothing deducted or counted), and one compact line per weekday with its
   windows ("08:30 – 11:30", "13:30 – 16:00"), a remove button per window and an add
   button (a new window: 08:30 – 11:30 on an empty day, otherwise one hour starting an
   hour after the last; at most 3 per day, then the button is disabled;
   `logic/coreTimeEdit.ts`). A change is checked on a copy of the rules first
   (`logic/timeRulesCheck.ts`): a frame, break window or core time window that ends
   before it starts, or core time windows of a day that overlap, are not saved and the
   message "... - not saved" stays next to the fields until the next valid change.
   Reset to defaults also restores the default core time.
4. **Flextime** - start balance (hours, may be negative: "-12,5") and start date
   ("days before it are ignored"), the balance today, the **monthly payout**
   (group "Monatliche Auszahlung": rows "Ab <Monat> <Jahr>" + "<Stunden> pro Monat"
   + remove; **Zeile hinzufügen** adds the month after the last row (or this month)
   with the last row's hours and puts the cursor into the hours; a month used by
   another row cannot be chosen; 0 to 200 h; empty = no payout; one hint that it is
   deducted at every month end like the "Umbuchung" of the SAP time statement and
   differs per employee - `sections/flextime/PayoutList.tsx`,
   `setFlextimePayouts`; rules in `docs/features/time-rules.md`; under the rows one
   plain sentence per row of what happens, "Ab Oktober 2026 werden am Ende jedes
   Monats 10,00 h vom Gleitzeitkonto abgezogen." / "Ab ... wird nichts mehr
   abgezogen." - `sections/flextime/PayoutSummary.tsx`), only when there are payout
   rows the group **Monate ohne Auszahlung** (`settings.flextime.payoutSkips`): one
   row per skipped month ("Oktober 2026 · 10,00 h nicht abgezogen", or "Für diesen
   Monat ist keine Auszahlung eingestellt"), × removes it ("doch ausgezahlt"); below,
   month + year selects (default: last month) and **Monat hinzufügen** (disabled
   when that month is already listed); the hint says the Timesheet's month panel
   switches the same list - `sections/flextime/PayoutSkips.tsx`, `setPayoutSkipped`,
   one undo step each), and the **corrections** list
   ("payouts or corrections made by HR"): date, hours with sign, note, remove; **Add
   correction** adds today with 0 h and puts the cursor into the hours. A click on a
   correction in Prüfen › Gleitzeit und Urlaub opens this section with the corrections
   of that date marked (accent background) and scrolled into view (`params.date`; the
   same for vacation corrections).
5. **Vacation** - the current vacation year's account as tiles, titled "Vacation
   year 2026" (start 1 January) or "Vacation year 1 Sep 2026 – 31 Aug 2027" (Entitlement, Carry-over, Corrections
   when not 0, Taken = vacation hours up to today, Planned = vacation hours after
   today, Remaining). Every tile shows hours with the unit and two decimals, exactly
   like the top-bar Vacation chip ("143.50 h"); the tiles share the row in even
   columns (wrapping on small windows). Then the yearly
   entitlement in hours (vacation is managed in hours only - no conversion to days;
   any amount can be taken, even 1 h); **Vacation
   year starts on** - a day and a month select (default 1 January; 29 February is not
   offered; switching the month clamps the day, e.g. 31 -> 30), with the hint that
   the entitlement is granted on this day and it differs per employee
   (`sections/vacation/YearStartField.tsx`). When carry-over values are stored,
   changing it asks first: the values stay under their year (no conversion) and
   should be checked - the SAP check can set the right one. Then carry-over per
   vacation year, labelled "2026" (start 1 January) or "1 Sep 2026 – 31 Aug 2027"
   (one field per vacation year that has a carry-over, a vacation correction or a
   vacation day, plus the current and the next one - `logic/vacationYears.ts`; 0 or
   empty removes the entry), and the corrections list (a correction counts in the
   vacation year of its date).
6. **Public holidays** ("Feiertage") - answers "which days are really free?".
   - **Intro** in two plain sentences: the 13 statutory holidays (Arbeitsruhegesetz:
     1 Jan, 6 Jan, Easter Monday, 1 May, Ascension, Whit Monday, Corpus Christi,
     15 Aug, 26 Oct, 1 Nov, 8 Dec, 25 Dec, 26 Dec) apply to everyone in Austria and are
     always in the list; shops open on some of them (8 Dec) only because of a special
     rule for retail - the day off stays; further days off (24 / 31 Dec, company days)
     depend on the collective agreement or company.
   - **"Freie Tage laut Kollektivvertrag oder Firma"**: two switches **"24. Dezember
     frei"** and **"31. Dezember frei"** (default on, as before) for every year
     (`settings.companyDays`). By law both are working days. Flipping a switch
     changes every stored year at once (one undo step) - except years set on their
     own (see below), which keep what they are.
   - **Year switcher** (generates a missing year: statutory holidays and 24 / 31 Dec
     per switch, `ensureHolidayYears`) and **the year's list**: date, name (rename in
     place, also statutory ones), a quiet tag why the day is free, and the action:
     - **"gesetzlich"** (13 statutory): no remove button; the tag's tooltip says why
       ("kann nicht entfernt werden. Umbenennen geht.");
     - **"frei laut Firma / KV"**: 24 / 31 Dec and own days. Own days: remove. 24 / 31
       Dec: "In {year} Arbeitstag" - that year only becomes a working day;
     - a year set on its own shows it in words under the name: a 24 / 31 Dec that is a
       working day although the switch says free stays in the list, struck through,
       tag "Arbeitstag", "2019: laut SAP Arbeitstag" (from the SAP import) or
       "2019: Arbeitstag" (set by hand or by an older version), with **"In 2019 doch
       frei"**; a 24 / 31 Dec free while the switch is off: "2019: laut SAP frei" /
       "2019: nur in diesem Jahr frei". 24 / 31 Dec off by the switch get no row.
   - The last row adds an **own day off** (date of that year + name, tagged "frei laut
     Firma / KV"; a date that is already in the list is renamed; 24 / 31 Dec become
     free in that year; switching the year clears the row and its message). Below it
     a hint: Good Friday and the patron saint's day of the federal state (e.g.
     15 Nov, Leopold) are not statutory - add them only if the company gives them off.
   - **Reset {year} to the Austrian calendar** (confirm, undoable): the 13 statutory
     holidays and 24 / 31 Dec per switch; own days, renames and years set by hand go,
     what SAP showed for that year stays.
   Built-in names follow the language until renamed (`holidayDisplayName`). The rule
   itself (every screen reads it through the stored list) is in `time-rules.md`,
   "Which days are free".
7. **SAP booking format** - the booking text template (placeholders `{lastName}`,
   `{firstName}`, `{period}` explained - the period "written in the language of the
   period below", with this month as example; empty not accepted). Placeholders the
   app does not know ("{unknown}") are listed in a quiet warning under the field;
   saving stays possible (`unknownPlaceholders`). A live "Looks like: Doe: November
   2026" line shows the real result - with an empty last name ": November 2026" - plus
   a note that some categories add " - project name" (see below) and, when the profile
   misses something, the profile note with **Open profile**. Then the **language of
   the period** (Deutsch / English, independent of the app language); the **decimal
   separator**; **Project name in the booking text** ("Projektname im Buchungstext",
   `sections/booking/AppendNameGroup.tsx`): a short explanation (items on one receiver,
   such as meetings and training on the own cost center, are told apart in SAP only by
   their text; the SAP bookings import uses it too), then "Add the project name for:"
   with one checkbox per category in category order (`Category.appendProjectNameToText`;
   each tick is one undo step) and a live "Example: Doe: November 2026 - Meetings"
   (the first ticked category's first active named project, else a sample name,
   `logic/appendName.ts`; nothing ticked: "No category ticked: booking texts get no
   project name"). Until round Z this was a switch per category in the Projects
   categories dialog. Then the **columns of "Copy for SAP"**: SAP's seven columns as checkboxes in
   SAP order with the SAP column labels (the last checked one cannot be unchecked; the
   hint says every copied line has all seven columns, a column switched off stays an
   empty cell so nothing shifts, and the project name is shown in the booking table but
   not copied); **Include a header row (SAP's column titles)**; and **one copied line**
   as a small table built with the same functions as the real copy (`bookingLine` +
   `sapCell`): all seven cells with SAP's titles as header, a switched-off column as a
   quiet "(empty)" cell; from the profile, the first active
   project with a code and its category (so a cost-center item shows its
   " - <project>" suffix), 8.5 h and this month (`logic/sapPreview.ts`).
   Other screens can open this section directly: `goTo('settings', { section: 'booking' })`
   (the Booking screen's **Change format**); `SettingsView` reacts to `params.section`.
8. **Sub-positions** ("Unterpositionen", `sections/SubPositionsSection.tsx`) - an
   intro in two sentences a newcomer gets: some projects are booked in SAP not on
   the project number but on sub-positions (project number + ending, e.g.
   AF123456.3.00.07); here you list them once per number beginning - this has
   nothing to do with the categories. The page never says "kind", "Projektart" or
   "group" (internally a list is a `SubPositionKind`). Then **one block per list**
   (`sections/subPositions/SubPositionKindBlock.tsx`). Its heading names all its
   beginnings: "Sub-positions for AF / MAF" / "Unterpositionen für AF / MAF" ("New
   list" while it has none, `subPositionListTitle`), with a remove button "Remove this
   list" (one undo step, a toast "List removed. Your projects keep their
   sub-positions." with Undo). Inside:
   - **Receiver begins with** (`PrefixChips.tsx`): one small chip per beginning
     ("AF ×", "MAF ×"; × removes it, one undo step) and a small field "+ Beginning"
     that adds one on Enter or leaving it (stored upper case). Empty, or already in
     any list, is refused: "Not saved. MAF is already in "Sub-positions for AF /
     MAF"." The first block has the hint that new projects whose receiver begins so
     get the sub-positions below, and that old spellings with an M in front count
     only when listed too.
   - **Sub-positions**: one row per entry with name, ending (a missing dot is added)
     and **How the receiver looks** (one of the user's own numbers of this list, else
     first beginning + "123456", muted, + the ending stressed), move up / down and
     remove. Every field saves on Enter or leaving it (one undo step; an empty name
     or an ending used twice in the list is refused with "Not saved. ...").
     **Add sub-position** opens an empty row that is stored once name and ending are
     filled (Enter or leaving the row; Escape drops it).
   - **Right after adding an entry**, under its row (`AddToProjectsQuestion.tsx`):
     "Also add it to your 37 existing AF projects?" ("(of them 30 archived)" when
     some are) with **Add to all** / **Only for new projects**. Counted are the
     projects of the list that have sub-positions but not this ending (archived
     ones too); projects that already have the ending are skipped, projects without
     any sub-positions are left to the line below. Nothing to count: no question.
     "Add to all" is one undo step with a toast ""Construction" added to 37
     projects." and Undo.
   - **Sub-positions still without a name** (`NameRepairLines.tsx`): per entry with a
     real name whose ending projects of the list have with only their number as name
     (empty, the ending with or without dot, or the full receiver - the SAP bookings
     import names them so while the list has no such entry): "12 projects have the
     sub-position .3.00.05 still without a name" with **Take over "Construction"**
     (one undo step, a toast with Undo). It shows as soon as an entry is named or
     added. A real name the user gave is never changed.
   - When projects of the list have no sub-positions at all and the list has
     entries: "4 AF projects have no sub-positions yet" with **Add all** - they get
     the whole list (one undo step, a toast with Undo; `GiveDefaultsLine.tsx`).

   Below the blocks **Add another list (e.g. for EN projects)** (`AddKind.tsx`) opens
   one small field "The new list is for receivers beginning with"; Enter or leaving
   creates the list (one undo step), Escape or leaving it empty closes it. Then a
   hint: the ending follows the project number and starts with a dot; renaming or
   removing an entry does not change the projects - they keep their sub-positions.
   Without any list a line says no project gets sub-positions automatically. New
   users start with one list "AF", "MAF" without entries. Details:
   `docs/features/projects.md` "Sub-positions".
9. **Appearance** - theme (System / Light / Dark), language (System (Deutsch) / English /
   Deutsch; "Applies to the whole app. The SAP booking text has its own setting"),
   show weekends. The same settings as the sidebar buttons and the timesheet
   switch; "System" (follow Windows) is chosen only here, the sidebar theme button
   flips between Light and Dark.
10. **Data** - the data folder path, **Open folder**, **Move data folder...** (a confirm
   explains first: an existing TimeLedger folder at the target is adopted, an empty one
   gets a copy of the files, a folder with other files, a partial or newer one is
   refused with a message; the old folder is never deleted; refused while saving
   fails; `docs/features/data-storage.md` "Moving the data folder"), **Your data** (one row each for
   Projects, Times and SAP bookings with its counts and **Export...**, **Import...**,
   **Delete...**; details `docs/features/data-areas.md`), **Create backup now** (saves
   first; refused with a message while saving fails - the copy would miss the latest
   changes), **Export everything to a file...** (the data in memory, saved or not, so it
   also rescues changes when saving fails; written atomically), **Import from a backup
   file...** (a dialog shows whose data, how many projects / days / SAP bookings and
   which period the file holds, then **Replace all data** makes a folder backup first -
   if that fails nothing changes - and calls `replaceAllData`; not undoable in the app,
   said so; a file that is not a backup, from a newer version, damaged, or with a value
   TimeLedger never writes (the shared data check, naming the place, e.g. "days › 2026 ›
   2026-02-31") gives a plain translated message - the error travels as a code,
   `backupErrorMessage` / `backupErrorCode` / `backupErrorPlace` in `@shared/importers`),
   **Delete everything...** (the question, then a backup, the typed word, one undo
   step; `docs/features/data-areas.md`), the app
   version, and - only in development and the browser preview - **Load demo data**
   (confirm). In the browser preview the folder path reads "(browser preview - demo
   data, no folder)", the folder buttons and "Create backup now" are disabled, each
   group with a one-line explanation; export downloads a file, import opens a file
   picker.
11. **Updates** - the version running (and the screen files when a small update runs),
   the state in plain words with the time of the last check, **Check now**, one button
   for a ready update (**Restart** / **Install and restart**; saves first, does nothing
   when saving fails), **Check for updates automatically at start** (the program's own
   `app-settings.json`, not the user's data, so no undo step). A dot on "Updates" and on
   Settings in the sidebar while an update waits. In the browser preview the rows are
   greyed with the reason. Details: `docs/features/updates.md`.

## Files

| File                                                                                                                                                                                                                                                                                               | Purpose                                                                                 |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| `SettingsView.tsx` (+ `.module.css`), `SettingsNav.tsx`                                                                                                                                                                                                                                            | Layout, section list                                                                    |
| `state/settingsUi.ts`                                                                                                                                                                                                                                                                              | Section ids, the chosen section                                                         |
| `parts/SettingsSection.tsx`, `parts/settings.module.css`                                                                                                                                                                                                                                           | Section frame (title, intro, actions), groups, shared layout                            |
| `parts/AdjustmentList.tsx`                                                                                                                                                                                                                                                                         | Flextime / vacation corrections                                                         |
| `sections/flextime/PayoutList.tsx` | Monthly payout rows (Settings > Flextime) |
| `sections/flextime/PayoutSummary.tsx`, `sections/flextime/PayoutSkips.tsx` | The rows in plain words; months without payout (Settings > Flextime) |
| `sections/vacation/YearStartField.tsx` | "Vacation year starts on" (Settings > Vacation) |
| `sections/SubPositionsSection.tsx`, `sections/subPositions/SubPositionKindBlock.tsx`, `PrefixChips.tsx`, `DefaultSubPositionList.tsx`, `AddToProjectsQuestion.tsx`, `NameRepairLines.tsx`, `ReceiverExample.tsx`, `GiveDefaultsLine.tsx`, `AddKind.tsx`, `SubPositions.module.css` | Settings > Sub-positions: one block per list (beginnings, entries, "also for existing projects?" under a new entry, sub-positions still without a name, projects without sub-positions), "Add another list" |
| `sections/UpdatesSection.tsx`, `sections/updates/UpdatesPreview.tsx`, `sections/updates/updates.module.css`, `logic/updateText.ts` (+ test) | Settings > Updates, its greyed browser version, the state and last-check texts |
| `parts/WarningLine.tsx` (+ `.module.css`)                                                                                                                                                                                                                                                                            | Quiet warning under a field (unknown placeholders)                                      |
| `sections/ProfileSection.tsx`, `WorkingTimeSection.tsx`, `FlextimeSection.tsx`, `VacationSection.tsx`, `HolidaysSection.tsx` (+ `holidays/CompanyDaySwitches.tsx`, `HolidayYearList.tsx`, `HolidayKindTag.tsx`, `HolidayAddRow.tsx`; rows `logic/holidayRows.ts` + test), `BookingSection.tsx` (+ `booking/BookingPreview.tsx`), `AppearanceSection.tsx`, `DataSection.tsx` (+ `data/BackupImportDialog.tsx`) | One file per section                                                                    |
| `sections/TimeRulesSection.tsx`, `sections/timeRules/*`                                                                                                                                                                                                                                            | Time rules: editor hook (check before save), frame fields, break fields, core time fields (`CoreTimeFields.tsx` + `.module.css`), worked example |
| `logic/timeRulesCheck.ts`, `logic/workedExample.ts` (test: `timeRules.test.ts`)                                                                                                                                                                                                                    | Validation, worked example; editing core time windows (`logic/coreTimeEdit.ts` + test)  |
| `logic/vacationYears.ts` (+ test)                                                                                                                                                                                                                                                                  | Years listed for carry-over                                                             |
| `sections/data/YourDataGroup.tsx`, `AreaRow.tsx`, `AreaImportDialog.tsx`, `AreaDeleteDialog.tsx`, `useDataAreaCommands.ts`, `DataAreas.module.css`; `logic/areaText.ts` (+ test) | Settings > Data > Your data (`docs/features/data-areas.md`) |
| `logic/backupSummary.ts`, `logic/sapPreview.ts` (test: `settingsLogic.test.ts`)                                                                                                                                                                                                                    | Import summary, copied-line preview, column toggling                                    |

Texts: `i18n/en/settings.ts`, `i18n/de/settings.ts`; Public holidays: `i18n/en/holidaySettings.ts`, `i18n/de/holidaySettings.ts`; Your data: `i18n/en/dataAreas.ts`, `i18n/de/dataAreas.ts`; Sub-positions: `i18n/en/subPositions.ts`, `i18n/de/subPositions.ts`; Updates: `i18n/en/updates.ts`, `i18n/de/updates.ts`.
