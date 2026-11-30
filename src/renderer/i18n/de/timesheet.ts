/** German texts of the Stundenerfassung: month, week lines and week grid. */
import type { Messages } from '../types'

export const timesheet: Messages['timesheet'] = {
  noProjectsTitle: 'Projekte anlegen, um Stunden zuzuweisen',
  noProjectsText:
    'Die Stundenerfassung zeigt deine Zeiten bereits. Um die Stunden zuzuweisen, leg Projekte an oder importiere sie aus deiner alten Arbeitsmappe.',
  weekends: 'Wochenende',
  weekendsTip: 'Samstag und Sonntag auch ohne Daten anzeigen',
  backTo: {
    booking: 'Zurück zur SAP-Buchung',
    sapCheck: 'Zurück zum SAP-Abgleich',
    insights: 'Zurück zur Auswertung'
  },
  year: {
    label: 'Monat',
    previous: 'Voriges Jahr',
    next: 'Nächstes Jahr',
    monthEmpty: '{month}: keine Stunden erfasst',
    monthFigures: '{month}: {worked} h Ist, {booked} h gebucht',
    monthFiguresShare: '{month}: {worked} h Ist, {share} auf Projekten, {booked} h gebucht',
    currentMonth: '{text} (aktueller Monat)'
  },
  month: {
    weeks: 'KW {first} – {last}',
    expandAll: 'Alle aufklappen',
    collapseAll: 'Alle zuklappen',
    byProject: '{month} nach Projekten',
    showPanel: '{month} nach Projekten anzeigen',
    hidePanel: 'Bereich ausblenden',
    subtitle: '{range}: der Zeitraum, den du in SAP buchst',
    noProjectHours: 'In diesem Monat noch keine Stunden auf Projekten.',
    assignedTooMuch: 'Zu viel zugewiesen',
    shareLabel: 'Anteil auf Projekten {share}',
    bookedOf: '{booked} h von {assigned} h gebucht',
    bookMonth: '{month} buchen',
    nothingToBook: 'Nichts zu buchen - in diesem Monat sind keine Stunden auf Projekten',
    targetTip:
      'Geplante Stunden. Urlaub, Zeitausgleich, Krankenstand, Arztbesuche und Feiertage sind bereits abgezogen.',
    payout: 'Auszahlung am Monatsende',
    payoutTip:
      'Deine Einstellung zieht am Ende jedes Monats {hours} h vom Gleitzeitkonto ab (Einstellungen > Gleitzeit). Wurde in diesem Monat nichts ausgezahlt, markier das hier.',
    payoutSkippedTip: 'Als nicht ausgezahlt markiert: Am Ende dieses Monats wird nichts abgezogen.',
    payoutSkip: 'Diesen Monat nicht ausgezahlt',
    payoutUnskip: 'Doch ausgezahlt'
  },
  figures: {
    target: 'Soll',
    worked: 'Ist',
    absence: 'Abwesenheit',
    overtime: 'Überstunden',
    onProjects: 'Auf Projekten',
    shareOnProjects: 'Anteil auf Projekten',
    restCostCenter: 'Rest, Kostenstelle',
    restStays: 'Rest, bleibt auf Kostenstelle',
    wholeWeek: 'Ganze Woche',
    total: 'Summe',
    onProjectsAfter: 'auf Projekten',
    plus: 'plus',
    minus: 'minus',
    overtimeNamed: 'Überstunden: {tip}',
    overtimeTip: 'Ist {worked} h, Soll {target} h',
    overtimeTipAbsences: 'Ist {worked} h, Soll {target} h (Abwesenheiten {absences} h abgezogen)'
  },
  week: {
    collapse: '{week}, zuklappen',
    lineLabel: '{week}, {range}',
    lineLabelShare: '{week}, {range}, {share} auf Projekten',
    thisWeek: 'diese Woche',
    noTimes: 'noch keine Zeiten',
    offDays: '{count} Tage',
    offDaysOne: '1 Tag',
    vacationDays: '{count} Tage Urlaub',
    vacationDaysOne: '1 Tag Urlaub',
    gridLabel: '{week}, Stunden',
    wholeWeekTip: 'Stunden für die Woche ohne bestimmten Tag',
    wholeWeekPartTip: 'Stunden für {range} ohne bestimmten Tag',
    wholeWeekLabel: 'Ganze Woche: {tip}',
    totalPartTip: 'Summe {range} - die Tage des anderen Monats zählen in ihrem Monat',
    restOfWeek: 'Rest der Woche',
    restOpenWeek: 'Ganze Woche: noch offener Rest',
    actions: 'Wochenaktionen',
    actionsLabel: '{week}: Aktionen',
    clearAll: 'Alle Zuweisungen dieser Woche entfernen',
    clearTitle: 'Alle Projektstunden der {week} ({range}) entfernen?',
    clearMessage:
      'Die Stunden, die in dieser Woche Projekten zugewiesen sind - an einzelnen Tagen und für die ganze Woche - werden entfernt. Zeiten und Abwesenheiten bleiben. Mit Strg+Z lässt sich das rückgängig machen.',
    clearMessageOther:
      'Die Stunden, die in dieser Woche Projekten zugewiesen sind - an einzelnen Tagen und für die ganze Woche - werden entfernt. Stunden an Tagen im {month} bleiben - sie zählen dort. Zeiten und Abwesenheiten bleiben. Mit Strg+Z lässt sich das rückgängig machen.',
    clearConfirm: 'Zuweisungen entfernen',
    book: 'Diese Woche buchen'
  },
  booking: {
    changed: 'Nach dem Buchen geändert - neu buchen',
    changedShort: 'Nach dem Buchen geändert',
    booked: 'Gebucht',
    bookedLong: 'In SAP gebucht',
    partial: 'Teilweise gebucht',
    changedWord: 'Geändert',
    openMore: '· {hours} h noch nicht',
    changedMore: '· in SAP umbuchen',
    speak: '· was du änderst, buchst du in SAP um',
    tipBooked: '{hours} h in SAP gebucht',
    tipPartial: '{booked} h gebucht, {open} h noch nicht',
    tipChanged: 'Nach dem Buchen geändert - in SAP umbuchen',
    tipChangedLine: '{day} {name}: gebucht {booked} h → jetzt {now} h',
    tipOpenLine: '{day} {name}: {hours} h',
    tipMore: '… und {count} weitere',
    cellOpen: 'Noch nicht in SAP gebucht',
    edited: 'Gebuchte Stunden geändert: {name}, {day} – {from} → {to} h',
    undo: 'Rückgängig',
    changedWeeks: 'nach dem Buchen geändert - neu buchen',
    openWeek: '{week} aufklappen'
  },
  over: {
    badge: '{hours} zu viel',
    tip: 'Mehr Stunden zugewiesen als gearbeitet'
  },
  swap: {
    menu: 'Projekt tauschen...',
    nameLabel: 'Projekt dieser Zeile tauschen: {name}',
    tip: 'Projekt tauschen',
    title: 'Projekt tauschen',
    subtitle: 'die Stunden bleiben, wie sie sind',
    inWeek: 'schon in dieser Woche',
    moves: 'Verschiebt {hours}: {what} in {week}.',
    and: '{a} und {b}',
    wholeWeek: 'Ganze Woche',
    merge: 'Legt die Stunden zu {to} dazu: {moved} + {existing} = {sum}.',
    rowGoes: 'Die Zeile {from} verschwindet.',
    notes: 'Notizen gehen mit.',
    stays: 'Die Tage im {month} ({range}) bleiben bei {from} - sie zählen dort.',
    empty: 'Die Zeile hat hier noch keine Stunden - sie bekommt nur das neue Projekt.',
    bookedTitle: 'Schon gebuchte Stunden tauschen?',
    bookedMessage:
      '{booked} von {from} in {week} sind schon in SAP gebucht. Nach dem Tausch zeigt die Woche „Nach dem Buchen geändert“ - dann buchst du in SAP um: {from} −{booked}, {to} +{booked}.',
    bookedConfirm: 'Trotzdem tauschen',
    done: '{from} → {to} · {hours} verschoben',
    undo: 'Rückgängig'
  },
  row: {
    actions: 'Zeilenaktionen',
    actionsLabel: '{name}: Aktionen',
    fillEveryDay: 'Rest jedes Tages auffüllen',
    fillAsWeek: 'Rest als Wochenstunden auffüllen',
    clearRow: 'Zeile leeren',
    editProject: 'Projekt bearbeiten',
    dayCell: '{name}, {day}, Stunden',
    weekCell: '{name}, ganze Woche, Stunden',
    total: '{name}, Summe der Woche',
    subUnnamed: 'Unterposition noch ohne Namen'
  },
  cell: {
    fillRest: 'Rest auffüllen',
    note: 'Notiz...',
    editNote: 'Notiz bearbeiten...',
    rest: 'Rest {hours}',
    restWord: 'Rest',
    withNote: '{label}, Notiz: {note}',
    booked: 'Gebucht {hours} h',
    bookedChanged: 'Gebucht {booked} h, jetzt {now} h',
    bookedDocument: 'Beleg {number}',
    nothingLeftDay: 'An diesem Tag ist nichts mehr zuzuweisen',
    nothingLeftWeek: 'In dieser Woche ist nichts mehr zuzuweisen',
    coveredByWeek: 'Schon über Ganze Woche abgedeckt',
    weekFull: 'Nichts aufzufüllen - diese Woche ist schon voll zugewiesen',
    notePlaceholder: 'Notiz zu diesen Stunden'
  },
  dayHead: {
    label: '{day}. {details}. Tagesdetails öffnen',
    otherMonth: 'Gehört zum {month} - zählt dort'
  },
  dayMenu: {
    clearAbsence: 'Abwesenheit entfernen',
    openDetails: 'Details öffnen'
  }
}
