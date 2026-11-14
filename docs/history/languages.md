# Languages - decision log

Why things are the way they are. Newest first within a date.

## 2026-11-14 - One rule for ranges; "Receiver" in English

Date ranges were written three ways (Insights "15. Okt 2026 – 14. Nov 2026", Booking
"28. Sep - 4. Okt 2026", Timesheet "1. - 30. Nov"). Now `formatDateRange` /
`fmt.dateRange` is the only date-range formatter: shared parts once, an en dash with
spaces, the year by default and left out with `{ year: false }` where the screen
already shows it (never when the ends are in different years). `fmt.range` joins any
other range ("KW 45 – 49", "Oktober – November 2026") with the same dash. Compact
clock-interval lists ("07:30-12:00") stay as they are - they are dense data, not
prose - and SAP texts keep SAP's own compact format ("KW41-45 2026"), which is why the
SAP Booking title of a custom range now has its own UI version (`periodTitle`).

English used "Code" (Projects, project dialog, Insights table, Import) and "Receiver"
(SAP Booking) for the same field. English now says "Receiver" everywhere, like German
"Empfänger"; only the data field and identifiers stay `code`.

## 2026-11-13 - English and German UI (language foundation)

- **Why now.** The owner decided the app must be available in German and English.
  Only the shell and the Timesheet existed; the five other screens were still
  placeholders. Introducing the language layer before they are built means they are
  written bilingual from the start instead of being converted later.
- **No library.** A small typed dictionary layer of our own (`src/renderer/i18n/`)
  is enough for two languages and a few hundred texts: plain objects, `{name}`
  placeholders, `useT()` / `translate()`. Considered: i18next / react-intl / FormatJS.
  They bring ICU message syntax, plural rules, lazy loading and a runtime we do not
  need, and their keys are not type-checked without extra tooling. Our version makes
  a typo in a key and a missing German text compile errors (German is typed against
  English) and costs no dependency. No plural helper was added: no text needed one
  (texts were phrased to avoid it).
- **Default follows the system.** `settings.ui.language` defaults to `'system'`:
  German when `navigator.language` starts with "de", otherwise English. Cached in
  localStorage like the theme so the first paint is already in the right language.
- **Formatting in one place.** `useFormat()` / `formatFor(lang)`; the pure helpers in
  `@shared/calendar/dateFormat.ts` got a language parameter that defaults to English,
  so existing callers (statistics labels) keep their output. German uses Austrian
  month names ("Jänner"). The SAP booking period labels keep standard German
  ("Januar") via `monthName` and their own setting `booking.periodLanguage` - the
  booking text must not change with the UI language.
- **Timesheet logic takes the language as its first parameter** instead of returning
  keys: the texts are sentences built from several parts (break rule, tooltip lines),
  and returning keys + params would push the assembly into every component.
- **Stored names with built-in defaults.** Holidays and categories are user data that
  start as built-in English defaults. Rule: show the translation while the stored name
  is still the English default, otherwise the stored name. New generated holidays get
  an optional stable `key` (`easterMonday`); holidays stored before have none and are
  recognised by date + English default name (`builtInHolidayKey`). The optional field
  is backward compatible, so no format version bump or migration. Categories are
  recognised by their built-in id + default name. Considered: translating the stored
  names in place (a migration) - rejected because it changes user data and breaks
  when the user switches the language.
- **Undo labels became keys** (`commit('editTimes', ...)`, type `UndoLabel`), so the
  undo tooltip follows the language even for steps recorded before a switch.
- **Hard-coded text check without the TypeScript API.** The project uses TypeScript 7
  (native compiler, no JavaScript compiler API), so the scanner test parses the
  files with rolldown's `parseAst` (ships with vite / electron-vite; no new package).
  It is a heuristic: it catches literal text in JSX, in text props, in menu items /
  confirm options and in `toast.*`, not text assembled in variables elsewhere.
- **Small layout change for German widths.** The figure columns of the week lines
  (Overtime, SAP) were widened slightly ("Überstunden", "nicht gebucht"), and the
  column header line now keeps the week lines' font size for its `em`-based grid
  (only the captions are small), so the header columns line up exactly with the
  figures below.

## 2026-11-14 - "Gearbeitet" becomes "Ist"

The owner asked for the classic counterpart of "Soll": Soll / Ist / Abwesenheit /
Überstunden. Every German label and tooltip that names the figure now says "Ist" (all
screens: Timesheet week and day panel, month panel, year strip, SAP Booking,
Insights); where a noun is needed: "Ist-Stunden" ("Tage mit Ist-Stunden", "Anteil an
den Ist-Stunden"); after a number: "80,4 h Ist". English keeps "Worked"; code
identifiers are unchanged. Deliberately kept: the over-assignment sentences ("Mehr
Stunden zugewiesen als gearbeitet", "... als gearbeitet wurden") - they describe the
act of working, and "als Ist" would read badly.


## 2026-11-14 - "Gestrichene Zeit" and "Kernzeit"

Work outside the frame time that is not credited is "Uncredited time" / "Gestrichene
Zeit" - the owner's own word ("gestrichen"). It must never name the automatic break
deduction ("Pause abgezogen"), which is normal and cannot be contested. Core time is
"Kernzeit". Both added to the glossary.
