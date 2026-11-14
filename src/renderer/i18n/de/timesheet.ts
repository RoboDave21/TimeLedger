/** German texts of the Stundenerfassung: month, week lines and week grid. */
import type { Messages } from '../types'

export const timesheet: Messages['timesheet'] = {
  noProjectsTitle: 'Projekte anlegen, um Stunden zuzuweisen',
  noProjectsText:
    'Die Stundenerfassung zeigt deine Zeiten bereits. Um die Stunden zuzuweisen, leg Projekte an oder importiere sie aus deiner alten Arbeitsmappe.',
  weekends: 'Wochenende',
  weekendsTip: 'Samstag und Sonntag auch ohne Daten anzeigen',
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
      'Geplante Stunden. Urlaub, Zeitausgleich, Krankenstand, Arztbesuche und Feiertage sind bereits abgezogen.'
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
    overtimeTip: 'Ist {worked} h, Soll {target} h',
    overtimeTipAbsences: 'Ist {worked} h, Soll {target} h (Abwesenheiten {absences} h abgezogen)'
  },
  week: {
    collapse: '{week}, zuklappen',
    lineLabel: '{week}, {range}',
    lineLabelShare: '{week}, {range}, {share} auf Projekten',
    thisWeek: 'diese Woche',
    noTimes: 'noch keine Zeiten',
    gridLabel: '{week}, Stunden',
    otherHalf: '{range} im {month}',
    wholeWeekTip: 'Stunden für die Woche ohne bestimmten Tag',
    wholeWeekLabel: 'Ganze Woche: {tip}',
    restOfWeek: 'Rest der Woche',
    actions: 'Wochenaktionen',
    actionsLabel: '{week}: Aktionen',
    clearAll: 'Alle Zuweisungen dieser Woche entfernen',
    clearTitle: 'Alle Projektstunden der {week} entfernen?',
    clearMessage:
      'Die Stunden, die in dieser Woche Projekten zugewiesen sind - an einzelnen Tagen und für die ganze Woche - werden entfernt. Zeiten und Abwesenheiten bleiben. Mit Strg+Z lässt sich das rückgängig machen.',
    clearConfirm: 'Zuweisungen entfernen',
    book: 'Diese Woche buchen',
    likeLastWeek: 'Wie letzte Woche',
    likeLastWeekReason: 'Wie letzte Woche ({reason})',
    likeLastWeekTip:
      'Überträgt die Projektanteile der letzten Woche als Wochenstunden auf diese Woche',
    noLastWeekHours: 'Letzte Woche hat keine Stunden auf aktiven Projekten',
    noWorkedHours: 'Diese Woche hat noch keine Ist-Stunden',
    replaceTitle: 'Wochenstunden der {week} ersetzen?',
    replaceMessage:
      'Die {hours} h, die der ganzen Woche zugewiesen sind, werden durch die Aufteilung der letzten Woche ersetzt. Stunden an einzelnen Tagen bleiben. Mit Strg+Z lässt sich das rückgängig machen.',
    nothingToAssign: 'Nichts zuzuweisen in {week} - alle Ist-Stunden sind auf Projekten'
  },
  booking: {
    changed: 'Nach dem Buchen geändert - neu buchen',
    changedShort: 'Nach dem Buchen geändert'
  },
  over: {
    badge: '{hours} zu viel',
    tip: 'Mehr Stunden zugewiesen als gearbeitet'
  },
  row: {
    actions: 'Zeilenaktionen',
    actionsLabel: '{name}: Aktionen',
    fillEveryDay: 'Rest jedes Tages auffüllen',
    fillAsWeek: 'Rest als Wochenstunden auffüllen',
    clearRow: 'Zeile leeren',
    dayCell: '{name}, {day}, Stunden',
    weekCell: '{name}, ganze Woche, Stunden',
    total: '{name}, Summe der Woche'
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
    nothingLeftDay: 'An diesem Tag ist nichts mehr zuzuweisen',
    nothingLeftWeek: 'In dieser Woche ist nichts mehr zuzuweisen',
    weekFull: 'Nichts aufzufüllen - diese Woche ist schon voll zugewiesen',
    notePlaceholder: 'Notiz zu diesen Stunden'
  },
  dayHead: {
    label: '{day}. {details}. Tagesdetails öffnen'
  },
  dayMenu: {
    clearAbsence: 'Abwesenheit entfernen',
    openDetails: 'Details öffnen'
  }
}
