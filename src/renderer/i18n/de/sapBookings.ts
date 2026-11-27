/** German texts of the SAP bookings import (glossary: docs/features/languages.md). */
import type { Messages } from '../types'

export const sapBookings: Messages['sapBookings'] = {
  title: 'SAP-Buchungen importieren',
  intro:
    'Wähle die Liste dessen, was du in SAP gebucht hast - für einen Monat oder eine Kalenderwoche. Auch viele Dateien auf einmal (bis 400) - jede für ihren Zeitraum, Dateien derselben Woche werden addiert. TimeLedger verteilt die Stunden nach deinen Ist-Stunden auf die Wochen.',
  format:
    'Der SAP-Listenexport als Text (.TXT, auch .XLS): eine Zeile pro Empfänger mit den Stunden.',
  choose: 'Dateien auswählen...',
  reading: 'Dateien werden gelesen...',
  pasteInstead: 'Stattdessen Text einfügen',
  hidePaste: 'Textfeld ausblenden',
  pasteLabel: 'SAP-Buchungen als Text',
  pastePlaceholder: 'Füge hier die Zeilen der SAP-Liste ein',
  showPreview: 'Vorschau zeigen',
  readFailed: 'Die Dateien konnten nicht gelesen werden: {error}',
  pasted: 'Eingefügter Text',
  chooseOther: 'Andere Dateien auswählen',
  cancel: 'Abbrechen',
  fileSummary: '{count} Zeilen · {hours} h',
  fileSummaryOne: '1 Zeile · {hours} h',
  nothingRecognised:
    'In dieser Datei stehen keine Buchungszeilen. Ist es die SAP-Liste der gebuchten Stunden?',
  rows: {
    period: 'Gebucht für',
    unknown: 'Ohne Projekt',
    existing: 'Schon eingetragen',
    notes: 'Gut zu wissen'
  },
  periodKindLabel: 'Gebucht für einen Monat oder eine Kalenderwoche',
  periodKinds: { month: 'Monat', week: 'Kalenderwoche' },
  monthLabel: 'Monat',
  yearLabel: 'Jahr',
  weekLabel: 'Kalenderwoche',
  chooseMonth: 'Auswählen...',
  fromFileName: 'aus dem Dateinamen erkannt - bitte prüfen',
  fromText: 'aus dem Buchungstext erkannt - bitte prüfen',
  notRecognised: 'nicht erkannt - bitte auswählen',
  weekHint: 'Bei „Kalenderwoche“: KW und Jahr; die Stunden kommen dann ganz in diese Woche.',
  weekSplit:
    'Diese Woche liegt in zwei Monaten: Die Stunden werden nach deinen Ist-Stunden auf ihre beiden Teile verteilt.',
  monthSplit: '{week} → {parts}',
  monthSplitPart: '{month} {hours}',
  edgeStart: '{month} beginnt hier am {date} – {days} gehören zu {week}',
  edgeStartOne: '{month} beginnt hier am {date} – {days} gehört zu {week}',
  edgeEnd: '{month} endet hier am {date} – {days} gehören zu {week}',
  edgeEndOne: '{month} endet hier am {date} – {days} gehört zu {week}',
  overlaps:
    'Dieser Zeitraum betrifft zum Teil dieselben Tage wie {file}. Wähle für eine der beiden Dateien einen anderen Zeitraum.',
  unknownChoiceLabel: 'Was mit {receiver} passiert',
  unknownCreate: 'Projekt anlegen',
  unknownSkip: 'Überspringen',
  unknownNameLabel: 'Name des neuen Projekts',
  unknownNamePlaceholder: 'Name (leer = nur {code})',
  unknownWithSub: 'mit Unterposition {names}',
  unknownWithSubs: 'mit Unterpositionen {names}',
  unknownSkipped: 'diese {hours} h kommen nicht in TimeLedger',
  periodIn: { month: 'im {name}', week: 'in KW {week} {year}' },
  existingValue: '{periodIn} stehen schon {hours} auf Projekten.',
  existingNone: '{periodIn} stehen noch keine Stunden auf Projekten.',
  modeLabel: 'Schon eingetragene Stunden',
  modes: { replace: 'Durch SAP ersetzen', keep: 'Behalten' },
  removed: 'Diese {hours} fallen weg; dafür kommen die Stunden aus SAP.',
  kept: 'Sie bleiben; die Stunden aus SAP kommen dazu.',
  idleKept: 'Sie bleiben – es wurde keine Buchungszeile gelesen, also wird nichts ersetzt.',
  copyOf: '{file} ist derselbe Beleg wie {other} – wird nur einmal gezählt.',
  conflict:
    '{file} hat die Belegnummer {documentNo} von {other}, aber andere Zeilen. Die falsche Datei entfernen – bis dahin lässt sich nichts übernehmen.',
  knownKept: 'Schon importiert, bleibt: {files}. Nur die neuen Belege daneben werden übernommen.',
  notEntered: '{receiver}: insgesamt {hours} h - nichts einzutragen',
  corrections: '{count} Korrekturzeilen mit negativen Stunden - pro Empfänger verrechnet',
  earlierReplace:
    'Schon importiert - die frühere Übernahme dieses Zeitraums wird ersetzt, ohne Korrekturbuchung.',
  earlierKeep:
    'Schon importiert - mit „Behalten" bleibt dieser Zeitraum, wie er ist; nichts wird doppelt eingetragen.',
  correctionsOne: '1 Korrekturzeile mit negativen Stunden - pro Empfänger verrechnet',
  personnel: 'Personalnummer in der Datei: {numbers} - deine (Einstellungen > Profil): {own}',
  tableTitle: 'So kommen die Stunden in die Wochen',
  tableHint: {
    worked:
      'verteilt nach deinen Ist-Stunden · jede Zeile ergibt genau die SAP-Summe · als „Ganze Woche“',
    target:
      'in diesem Zeitraum noch keine Ist-Stunden: verteilt nach Soll · jede Zeile ergibt genau die SAP-Summe · als „Ganze Woche“',
    days: 'in diesem Zeitraum weder Ist noch Soll: verteilt nach Tagen · jede Zeile ergibt genau die SAP-Summe · als „Ganze Woche“'
  },
  tableLabel: 'Stunden pro Woche aus {file}',
  columns: { project: 'Projekt', week: 'KW {week}', sap: 'SAP' },
  badges: {
    new: 'neu',
    newSub: 'neue Unterposition',
    activates: 'archiviert, wird aktiv',
    spelling: 'bei dir {code} - wird wie in SAP geschrieben',
    spellingKept: 'SAP schreibt {code} - bleibt, es hat spätere Stunden'
  },
  existingRow: 'schon eingetragen, bleibt',
  sums: {
    onProjects: 'Auf Projekten',
    worked: 'Ist',
    rest: 'Rest, bleibt auf Kostenstelle'
  },
  over: '{hours} zu viel',
  overTip: 'Mehr Stunden zugewiesen als gearbeitet',
  overWhyKeep:
    '{weeks}: mehr auf Projekten als gearbeitet - wegen der schon eingetragenen Stunden. Nach dem Übernehmen in der Stundenerfassung ausgleichen, oder oben „Durch SAP ersetzen“ wählen.',
  overWhySap:
    '{weeks}: mehr auf Projekten als gearbeitet - in SAP steht dort mehr, als du gearbeitet hast. Prüfe die Ist-Stunden in der Stundenerfassung.',
  noPeriodYet: 'Wähle oben den Zeitraum, dann siehst du, wie die Stunden in die Wochen kommen.',
  markBooked: 'Als in SAP gebucht markieren',
  markBookedHint: '- sie stehen ja schon in SAP',
  apply: '{hours} h übernehmen',
  applyNothing: 'Nichts zu übernehmen',
  applied: '{hours} h aus SAP übernommen',
  doneBanner: '{hours} h aus SAP stehen jetzt in der Stundenerfassung, als „Ganze Woche“.'
}
