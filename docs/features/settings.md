# Settings

Everything the user can configure, one section at a time. Code:
`src/renderer/features/settings/`. Decisions: `docs/history/settings.md`.

## What the user sees

A section list on the left (a vertical tab list: Up / Down / Home / End), the chosen
section on the right. The chosen section is remembered while the app runs
(`state/settingsUi.ts`). Every field has a label and, where the meaning is not
obvious, a short hint below it. **Changes apply and save immediately** and each is one
undo step (Ctrl+Z); text fields save on Enter or when leaving the field (Escape
reverts), not per keystroke. Invalid input is marked red and not saved.

1. **Profile** - first name, last name, personnel number, cost center ("the sending
   cost center in SAP"), activity type ("usually the same as the cost center"). The
   intro says these values appear in every line of the SAP booking table.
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
   window. A change is checked on a copy of the rules first (`logic/timeRulesCheck.ts`):
   a frame or window that ends before it starts is not saved and the message
   "... - not saved" stays next to the fields until the next valid change.
4. **Flextime** - start balance (hours, may be negative: "-12,5") and start date
   ("days before it are ignored"), the balance today, and the **corrections** list
   ("payouts or corrections made by HR"): date, hours with sign, note, remove; **Add
   correction** adds today with 0 h and puts the cursor into the hours.
5. **Vacation** - this year's account as tiles (Entitlement, Carry-over, Corrections
   when not 0, Taken = up to today, Planned = after today, Remaining), the yearly
   entitlement in hours with "= 22.6 days of 8.5 h (Monday)" next to it, carry-over per
   year (one field per year that has a carry-over, a vacation correction or a vacation
   day, plus the current and the next year - `logic/vacationYears.ts`; 0 or empty
   removes the year's entry), and the corrections list.
6. **Public holidays** - year switcher (generates a missing year from the Austrian
   calendar, `ensureHolidayYears`), the list (date, name - rename in place, remove), a
   last row to add a holiday (date of that year + name; a date that is already a
   holiday is renamed), and **Reset {year} to the Austrian calendar** (confirm,
   undoable). Built-in names follow the language until renamed (`holidayDisplayName`).
7. **SAP booking format** - the booking text template (placeholders `{lastName}`,
   `{firstName}`, `{period}` explained; empty not accepted) with a live "Looks like:
   Doe: November 2026" line and a note on the categories' "add the project name"
   option; the **language of the period** (Deutsch / English, independent of the app
   language); the **decimal separator**; the **columns of "Copy for SAP"** as
   checkboxes in SAP order with the SAP column labels (the last checked one cannot be
   unchecked); **Include a header row**; and **one copied line** as a small table built
   with the real `bookingCell` from the profile, the first active project with a code
   and 8.5 h (`logic/sapPreview.ts`).
   Other screens can open this section directly: `goTo('settings', { section: 'booking' })`
   (the Booking screen's **Change format**); `SettingsView` reacts to `params.section`.
8. **Appearance** - theme (System / Light / Dark), language (System (Deutsch) / English /
   Deutsch), show weekends. The same settings as the sidebar buttons and the timesheet
   switch.
9. **Data** - the data folder path, **Open folder**, **Move data folder...** (a confirm
   explains first: an existing TimeLedger folder at the target is adopted, otherwise the
   files are copied; the old folder is never deleted), **Create backup now**, **Export
   everything to a file...**, **Import from a backup file...** (a dialog shows whose
   data, how many projects / days / SAP bookings and which period the file holds, then
   **Replace all data** calls `replaceAllData`; not undoable, said so), the app
   version, and - only in development and the browser preview - **Load demo data**
   (confirm). In the browser preview the folder buttons and "Create backup now" are
   disabled with a one-line explanation; export downloads a file, import opens a file
   picker.

## Files

| File                                                                                                                                                                                                                                                                                               | Purpose                                                                                 |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| `SettingsView.tsx` (+ `.module.css`), `SettingsNav.tsx`                                                                                                                                                                                                                                            | Layout, section list                                                                    |
| `state/settingsUi.ts`                                                                                                                                                                                                                                                                              | Section ids, the chosen section                                                         |
| `parts/SettingsSection.tsx`, `parts/settings.module.css`                                                                                                                                                                                                                                           | Section frame (title, intro, actions), groups, shared layout                            |
| `parts/AdjustmentList.tsx`                                                                                                                                                                                                                                                                         | Flextime / vacation corrections                                                         |
| `sections/ProfileSection.tsx`, `WorkingTimeSection.tsx`, `FlextimeSection.tsx`, `VacationSection.tsx`, `HolidaysSection.tsx` (+ `holidays/HolidayAddRow.tsx`), `BookingSection.tsx` (+ `booking/BookingPreview.tsx`), `AppearanceSection.tsx`, `DataSection.tsx` (+ `data/BackupImportDialog.tsx`) | One file per section                                                                    |
| `sections/TimeRulesSection.tsx`, `sections/timeRules/*`                                                                                                                                                                                                                                            | Time rules: editor hook (check before save), frame fields, break fields, worked example |
| `logic/timeRulesCheck.ts`, `logic/workedExample.ts` (test: `timeRules.test.ts`)                                                                                                                                                                                                                    | Validation, worked example                                                              |
| `logic/vacationYears.ts` (+ test)                                                                                                                                                                                                                                                                  | Years listed for carry-over, hours in days                                              |
| `logic/backupSummary.ts`, `logic/sapPreview.ts` (test: `settingsLogic.test.ts`)                                                                                                                                                                                                                    | Import summary, copied-line preview, column toggling                                    |

Texts: `i18n/en/settings.ts`, `i18n/de/settings.ts`.
