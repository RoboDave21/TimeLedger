# Languages (English / German)

TimeLedger's user interface is available in English and German. Code, comments,
docs and translation keys stay English; every text a user reads or hears comes from
the dictionaries. Code: `src/renderer/i18n/`. Decisions: `docs/history/languages.md`.

## In plain language

- The language follows the Windows language (German if it is German, otherwise
  English) unless it is chosen explicitly: the **language button** in the sidebar
  footer (next to the theme button) offers System / English / Deutsch, and so does
  Settings > Appearance. Changing it switches every text, number and
  date at once and is one undo step.
- Numbers and dates follow the language: German "8,5", "42 %", "KW 46", "Mo 9.",
  "9. – 13. Nov 2026", "Jänner"; English "8.5", "42%", "Week 46", "Mon 9",
  "9 – 13 Nov 2026". Clock times are "07:30" in both. Typing hours accepts "8,5" and
  "8.5" in both.
- **Two notations for an amount of time:** decimal hours ("10,45 h", `hours`) for
  everything that is summed, compared or booked; hours and minutes ("11 h 10 min",
  "13 min", `minutes`, the same in both languages) for time that comes straight from
  clock times - stamped time, the frame cut, the break deduction, a day's uncredited
  time. The clock-like "11:10" is only for clock times, never for a duration on the
  Timesheet (`duration` "1:05" is left for the Settings example only).

## Ranges (dates, weeks, months)

One rule for every range in the UI, one formatter: `fmt.dateRange(from, to)`
(`formatDateRange` in `@shared/calendar`), and `fmt.range(a, b)` for other ranges.

- **One dash:** an en dash with a space on each side: "1. – 30. Nov 2026",
  "KW 45 – 49", "Oktober – November 2026". Never a hyphen ("-") between the two ends.
- **Shared parts once:** same month "1. – 30. Nov 2026" / "1 – 30 Nov 2026"; same
  year "28. Sep – 4. Okt 2026" / "28 Sep – 4 Oct 2026"; different years
  "15. Okt 2026 – 14. Jän 2027" / "15 Oct 2026 – 14 Jan 2027"; one day "9. Nov 2026".
- **Year by option:** `fmt.dateRange(from, to, { year: false })` leaves the year out
  where the context already shows it (the timesheet's weeks under "November 2026",
  week tooltips in a chart). Ends in different years always keep their years.
- Ranges inside dictionary texts ("KW {first} – {last}", "06:45 – 19:00" in running
  text) use the same dash.
- **Not covered:** the compact clock-interval lists ("07:30-12:00, 12:30-16:00" in the
  day panel, the GFOS preview) keep their short form, and the SAP texts (period
  labels such as "KW41-45 2026", the booking text) are SAP's format and never change
  with this rule.
- **Not affected:** the SAP booking text and period labels have their own language
  setting (`settings.booking.periodLanguage`); the SAP column labels; user data
  (project names, notes) is never translated.
- Built-in **public holidays** and **categories** are shown translated while their
  stored name is still the built-in English default. Once the user renames one (or
  for anything the user added) the stored name is shown as it is.

## How it works

- **Dictionaries** are plain TypeScript objects, one file per area, in `i18n/en/`
  (the source of truth) and `i18n/de/`. Each German file is typed against the English
  one (`Messages['timesheet']`), so a missing or extra key is a compile error. Values
  are plain strings with `{name}` placeholders.
- **Keys** are dotted paths (`timesheet.week.wholeWeek`); `MessageKey` is the union of
  all of them, so a typo in a key does not compile.
- **Components:** `const t = useT()` then `t('timesheet.week.book')` or
  `t('booking.openDay', { date })`. `useFormat()` gives the formatters (`hours`,
  `signedHours`, `percent`, `clock`, `duration`, `minutes`, `dateShort`, `dateLong`,
  `dayAndMonth`, `dayMonthYear`, `weekdayDay`, `dayName`, `dateRange`, `range`,
  `monthName`, `monthShort`, `monthYear`, `weekdayShort`, `weekdayLong`, `weekLabel`). Both re-render the
  component when the language changes. `HoursValue` and `HoursInput` already use them.
- **Pure logic** gets the language as its **first parameter** (`dayDetailLines(lang,
  day, entry, rules)`) and uses `translate(lang, key, params)` and `formatFor(lang)`.
  Components get the language with `useLanguage()`.
- **Other non-React code** that runs in the app (event handlers in `.ts` files,
  class components) uses `currentT()` / `getLanguage()`.
- **Undo steps** are recorded as keys of the `undo` area (`commit('editTimes', ...)`);
  the sidebar shows them translated. Input errors the user can cause are thrown as
  `UserError(key)` (`@renderer/data`), which `errorMessage()` shows in the UI language.
- **Display names:** `holidayDisplayName(holiday, lang)` and
  `categoryDisplayName(category, lang)` in `i18n/displayNames.ts`. Generated holidays
  carry a stable `key` (`easterMonday`); older stored holidays are recognised by date
  and English default name (`builtInHolidayKey` in `@shared/calendar`).
- **Language setting:** `settings.ui.language` (`'system' | 'en' | 'de'`);
  `resolveLanguage(setting, navigator.language)` (`@shared/util`) picks the language.
  `i18n/languageStore.ts` keeps the current language, sets `<html lang>` and caches
  the preference in localStorage, applied in `main.tsx` before the first paint.

## How to add a text

1. Add the key to the right area file in `i18n/en/` (e.g. `en/timesheet.ts`).
2. Add the same key to the matching file in `i18n/de/` - the compiler reports it
   until you do. Use the glossary below.
3. Use it: `t('timesheet.month.bookMonth', { month })`.
4. `npm test` checks that both languages have the same keys, no empty texts and the
   same placeholders, and scans `src/renderer/` for hard-coded text
   (`i18n/hardcodedText.test.ts`: JSX text, `aria-label`/`title`/`placeholder`/`label`
   and similar props, menu items and confirm options, `toast.*`). A genuine exception
   (a symbol, a product name) goes into its commented `ALLOWED` list.

A new area: create `en/<area>.ts`, add it to `en/index.ts`, then `de/<area>.ts` typed
`Messages['<area>']` and add it to `de/index.ts`.

## How to add a language

1. Add the code to `Language` in `src/shared/types/settings.ts`.
2. Add a folder `i18n/<code>/` with the same files as `de/`, and add it to
   `DICTIONARIES` in `i18n/translate.ts`.
3. Add weekday and month names in `src/shared/calendar/names.ts`, the number rules in
   `src/shared/util/language.ts` and the date patterns in `dateFormat.ts`.
4. Teach `resolveLanguage` the system language prefix, add the option to
   `app/Sidebar/LanguageMenu.tsx` and `common.languageNames`.

## German wording - glossary

Neutral and short, no formal address ("Sie"); where an address cannot be avoided use
"du". Keep "SAP", "PSP" and project codes as they are.

| English | German |
| ------- | ------ |
| Timesheet | Stundenerfassung |
| Booking | SAP-Buchung |
| Insights | Auswertung |
| Projects | Projekte |
| Import | Import |
| Check | Prüfen |
| Settings | Einstellungen |
| Today | Heute |
| Week 46 | KW 46 |
| Worked | Ist (noun: Ist-Stunden; after a number: "80,4 h Ist"). Over-assignment sentences keep the verb: "Mehr Stunden zugewiesen als gearbeitet" |
| Target | Soll (long form: Sollarbeitszeit) |
| Absence | Abwesenheit |
| Overtime | Überstunden |
| Flextime (balance chip) | Gleitzeit |
| Vacation | Urlaub |
| Flextime off | Zeitausgleich |
| Doctor's visit | Arztbesuch |
| Sick | Krank |
| Office | Büro |
| Home office | Homeoffice |
| Partly home office (a day with home office and office / training) | teilweise Homeoffice (legend: "Halb blau: teilweise Homeoffice") |
| Business trip | Dienstreise (days: Dienstreise-Tage) |
| Passive travel time (travelling as a passenger, credited like office; only in the SAP check's texts - the timesheet shows it as Dienstreise) | Passive Reisezeit |
| Training | Schulung (a whole day: "Schulung, ganzer Tag"; days: Schulungstage) |
| Short-time work | Kurzarbeit |
| Other absence | Sonstige Abwesenheit |
| Public holiday | Feiertag |
| Break | Pause |
| Frame time | Rahmenzeit |
| Uncredited time (worked outside the frame time, not credited) | Gestrichene Zeit ("gestrichen"); never for the automatic break deduction - that stays "Pause abgezogen" |
| Credited by you (time a rule took, credited by hand) | Von dir angerechnet |
| Credit anyway / Other value… / take back | Trotzdem anrechnen / Anderer Wert… / zurücknehmen |
| Credit (in the uncredited-time list) | Anrechnen |
| Value credited by hand (SAP check) | Handwert ("1 Handwert von SAP bestätigt") |
| Core time | Kernzeit |
| Interval (clock times) | Zeitraum |
| On projects | Auf Projekten |
| Share on projects | Anteil auf Projekten |
| Rest, stays on cost center | Rest, bleibt auf Kostenstelle |
| Rest, cost center | Rest, Kostenstelle |
| Whole week | Ganze Woche |
| Whole month (the card below the weeks) | Ganzer Monat |
| this week (current week) | diese Woche |
| no times yet | noch keine Zeiten |
| Changed after booking | Nach dem Buchen geändert |
| Total | Summe |
| 0.5 over | 0,5 zu viel |
| More hours assigned than worked | Mehr Stunden zugewiesen als gearbeitet |
| Add project | Projekt hinzufügen |
| Recent | Zuletzt verwendet |
| booked / not booked | gebucht / nicht gebucht |
| Book October | Oktober buchen |
| Expand all / Collapse all | Alle aufklappen / Alle zuklappen |
| Weekends | Wochenende |
| Note | Notiz |
| Times | Zeiten |
| What was this day? (day panel) | Was war an diesem Tag? |
| Worked (the answer, a verb) | Gearbeitet |
| Whole day vacation | Ganzer Tag Urlaub |
| Vacation account / flextime account | Urlaubskonto / Gleitzeitkonto |
| 4.25 h are missing on the target | Es fehlen 4,25 h auf das Soll |
| Enter as vacation / Enter as sick | Als Urlaub eintragen / Als Krank eintragen |
| Enter vacation (several days) | Urlaub eintragen |
| Working day(s) | Arbeitstag(e) |
| Taken from the SAP time statement (`workedOverrideSource` `sapStatement`) | Aus SAP-Zeitnachweis übernommen |
| Taken from the old Excel workbook (`legacyExcel`) | Aus der alten Excel-Datei übernommen |
| Taken-over value (source unknown) | Übernommener Wert |
| Credited differently by SAP (days with SAP's value that differs from the rules) | Von SAP anders angerechnet |
| By your rules (the rules' value next to SAP's) | Nach deinen Regeln |
| SAP did not cut after 19:00 / cut more / cut less | SAP hat nach 19:00 nicht / mehr / weniger gestrichen |
| Drop file here / Drop files here | Datei hier ablegen / Dateien hier ablegen |
| reset | zurücksetzen |
| Add interval | Zeitraum hinzufügen |
| Saved / Saving... | Gespeichert / Speichert... |
| Undo / Redo | Rückgängig / Wiederholen |
| Cancel / Delete / Close | Abbrechen / Löschen / Schließen |
| Clear (a cell, a day) | Leeren |
| Ctrl (key cap) | Strg |
| Profile | Profil |
| Update(s), Settings > Updates | Update(s) |
| Check now / Check for updates | Jetzt suchen / nach Updates suchen |
| Restart / Install and restart / Later | Neu starten / Installieren und neu starten / Später |
| Up to date | Aktuell |
| Screen files (the small update) | Oberfläche |
| Personnel number | Personalnummer |
| Cost center (own; "sending cost center" in SAP) | Kostenstelle (in SAP: Sendende Kostenstelle) |
| Activity type | Leistungsart |
| Working time | Arbeitszeit |
| Time rules | Zeitregeln |
| Public holidays | Feiertage |
| SAP booking format | SAP-Buchungsformat |
| Copy for SAP | Für SAP kopieren |
| Sub-position (of a PSP element) | Unterposition |
| Ending (of a sub-position, ".3.00.07") | Endung |
| List of sub-positions (Settings; internally a "kind" - never "Projektart" or "Gruppe" in the UI) | Liste ("Unterpositionen für AF / MAF") |
| Sub-position without a name (only its number) | Unterposition ohne Namen |
| Period | Zeitraum |
| Month / Week / Day / Custom range | Monat / Woche / Tag / Freier Zeitraum |
| To book now | Jetzt zu buchen |
| Already booked | Bereits gebucht |
| Only hours not booked yet | Nur noch nicht gebuchte Stunden |
| Mark as booked | Als gebucht markieren |
| Posting date | Buchungsdatum |
| Text for this booking | Text für diese Buchung |
| History (of bookings) | Verlauf |
| Take back this booking | Buchung zurücknehmen |
| Copy again | Erneut kopieren |
| Change format | Format ändern |
| Receiver (SAP; also the project field - never "Code" in the UI) | Empfänger |
| Appearance | Darstellung |
| Theme | Farbschema |
| Language | Sprache |
| Data | Daten |
| Backup | Sicherung |
| Archive / Restore | Archivieren / Wiederherstellen |
| Archived | Archiviert |
| Category | Kategorie |
| New project | Neues Projekt |
| Receiver of a project (stored as `code`) | Empfänger (hint: PSP-Element oder Kostenstelle) |
| Project without a name (only its receiver) | Projekt noch ohne Namen ("… - noch ohne Namen") |
| SAP document number | Belegnummer (short: "Beleg 123456789") |
| Create with number only (unknown receivers) | Nur mit Nummer anlegen |
| Adjustment / correction | Korrektur |
| Entitlement | Anspruch |
| Carry-over | Übertrag |
| Vacation year / Vacation year starts on | Urlaubsjahr / Urlaubsjahr beginnt am |
| Adjust carry-over (SAP check) | Übertrag anpassen |
| Taken / Planned / Remaining | Verbraucht / Geplant / Rest |
| Start balance | Startsaldo |
| Categories: Cost center, Development, Execution, Offers, Other | Kostenstelle, Entwicklung, Ausführung, Angebote, Sonstiges |
| Months | Jänner, Februar, März, ... (short: Jän, Feb, Mär, Apr, Mai, Jun, Jul, Aug, Sep, Okt, Nov, Dez) |
| Year | Jahr |
| Over time (the card with hours, overtime and flextime balance) | Verlauf |
| The year / month / period in days | Das Jahr / Der Monat / Der Zeitraum in Tagen |
| By category | Nach Kategorie |
| All projects | Alle Projekte |
| Weekdays | Wochentage |
| Share | Anteil |
| Working days | Arbeitstage |
| Home-office days | Homeoffice-Tage |
| Vacation days | Urlaubstage |
| Flextime balance | Gleitzeitsaldo |
| Export CSV | CSV exportieren |
| average | Durchschnitt |
| Clock times from GFOS | Zeiten aus GFOS |
| Old Excel workbook | Alte Excel-Arbeitsmappe |
| Paste from clipboard | Aus der Zwischenablage einfügen |
| Changes stored times | Ändert gespeicherte Zeiten |
| Unchanged / New | Unverändert / Neu |
| open (interval without end) | offen |
| Skipped lines | Übersprungene Zeilen |
| Write 3 days (GFOS) | 3 Tage schreiben |
| Import 3 days (workbook) | 3 Tage importieren |
| Keep my days / Replace with Excel | Meine Tage behalten / Durch Excel ersetzen |
| Flextime start | Gleitzeit-Start |
| Marker (URL, GLZ, FEI) | Markierung |
| SAP time statement ("Zeitnachweisliste") | SAP-Zeitnachweis |
| Check (screen with the SAP time statement check) | Prüfen |
| Check SAP time statement (title on Check) | SAP-Zeitnachweis prüfen |
| Project list (Import tab) | Projektliste |
| SAP bookings (Import tab) | SAP-Buchungen |
| Booked for (month / calendar week) | Gebucht für (Monat / Kalenderwoche) |
| Without project / Create project / Skip | Ohne Projekt / Projekt anlegen / Überspringen |
| Already entered / Replace with SAP / Keep | Schon eingetragen / Durch SAP ersetzen / Behalten |
| Mark as booked in SAP | Als in SAP gebucht markieren |
| Take over 135.00 h | 135,00 h übernehmen |
| Take over 978 projects | 978 Projekte übernehmen |
| Small typos (read correctly) | Kleine Schreibfehler (richtig gelesen) |
| Evaluation period | Auswertungszeitraum |
| Credited time (SAP "Ist.Z.") | Angerechnete Zeit ("SAP hat 0,25 h weniger angerechnet") |
| Flextime change (of a day) | Gleitzeit-Änderung |
| Take times from SAP / Take all times from SAP | Zeiten aus SAP übernehmen / Alle Zeiten aus SAP übernehmen |
| Take SAP value | SAP-Wert übernehmen |
| Take as flextime correction | Als Gleitzeit-Korrektur übernehmen |
| Flextime transfer | Gleitzeit-Umbuchung |
| Core-time violation | Kernzeitverletzung |
| Remaining vacation | Resturlaub |
| Agrees now / fixed | Stimmt jetzt / behoben |
| Difference (SAP - TimeLedger) | Differenz |
| SAP columns of "Copy for SAP" and its header row (SAP's own titles, in every UI language): Sending cost center / Activity type / Receiver / Hours / Unit / Personnel no. / Text | Sendestelle / SL-ST-Art / Empfänger-PSP-Element / Menge gesamt / ME / Personalnummer / Text |

Holidays (Austrian usage): Neujahr, Heilige Drei Könige, Ostermontag, Staatsfeiertag,
Christi Himmelfahrt, Pfingstmontag, Fronleichnam, Mariä Himmelfahrt, Nationalfeiertag,
Allerheiligen, Mariä Empfängnis, Heiliger Abend, Christtag, Stefanitag, Silvester.

## Known gaps

- Error messages of programming errors in the data layer (`assertHc`, unknown ids) and
  most messages from the main process (file errors) are English only. The errors the
  user can cause from the UI (an interval ending before it starts) and the errors of
  reading an old Excel workbook or a backup file (sent as codes) are translated.
- The UI gallery (developer view) stays English.
