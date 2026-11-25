/** German texts of the Auswertung. */
import type { Messages } from '../types'

export const insights: Messages['insights'] = {
  period: {
    label: 'Zeitraum',
    kinds: { year: 'Jahr', month: 'Monat', custom: 'Freier Zeitraum' },
    previous: 'Voriger Zeitraum',
    next: 'Nächster Zeitraum',
    from: 'Von',
    to: 'Bis',
    upToToday: 'Bis heute, {date}'
  },
  figures: {
    label: 'Zahlen des Zeitraums',
    shareSub: 'Anteil {share}',
    workingDays: 'Arbeitstage',
    workingDaysTip: 'Tage mit Ist-Stunden',
    homeOfficeDays: 'Homeoffice-Tage',
    homeOfficeDaysTip: 'Tage mit mindestens einem Homeoffice-Zeitraum',
    businessTripDays: 'Dienstreise-Tage',
    businessTripDaysTip: 'Tage mit mindestens einem Zeitraum Dienstreise oder Passive Reisezeit',
    trainingDays: 'Schulungstage',
    trainingDaysTip: 'Tage mit einem Zeitraum Schulung oder einem ganzen Schulungstag',
    shortTimeDaysValue: '{count} Tage',
    shortTimeDaysOne: '1 Tag',
    shortTimeDaysTip: 'Arbeitstage mit Kurzarbeit (jeder kostet sein Soll an Gleitzeit)',
    vacationDays: 'Urlaubstage',
    vacationDaysTip: 'Arbeitstage mit Urlaub (ein halber Tag zählt als einer)',
    flextimeAt: 'Gleitzeitsaldo am {date}',
    flextimeTip:
      'Der laufende Gleitzeitsaldo am Ende dieses Tages - nicht dasselbe wie die Überstunden des Zeitraums'
  },
  hoursOverTime: {
    title: 'Stunden im Verlauf',
    subtitleMonths:
      'Ist-Stunden pro Monat nach Kategorie; der Strich auf jedem Balken ist das Soll',
    subtitleWeeks: 'Ist-Stunden pro Woche nach Kategorie; der Strich auf jedem Balken ist das Soll',
    worked: 'Ist',
    target: 'Soll',
    rest: 'Rest, Kostenstelle',
    tableCaption: 'Ist-Stunden nach Kategorie und Soll pro {bucket}'
  },
  byCategory: {
    title: 'Nach Kategorie',
    subtitle:
      'Stunden und Anteil an den Ist-Stunden; Klick auf eine Kategorie filtert die Projektliste',
    filterTip: 'Nur {category} in der Projektliste zeigen',
    filterActive: 'In der Projektliste: {category}. Nochmals klicken zeigt alle.',
    rest: 'Rest, Kostenstelle'
  },
  topProjects: {
    title: 'Größte Projekte',
    subtitle: 'Die zehn Projekte mit den meisten Stunden',
    allProjects: 'Alle Projekte',
    more: '{count} weitere Projekte in der Liste unten'
  },
  overtime: {
    title: 'Überstunden und Gleitzeit',
    subtitleMonths:
      'Überstunden pro Monat (Balken) und der Gleitzeitsaldo am Ende jedes Monats (Linie)',
    subtitleWeeks:
      'Überstunden pro Woche (Balken) und der Gleitzeitsaldo am Ende jeder Woche (Linie)',
    overtime: 'Überstunden',
    balance: 'Gleitzeitsaldo',
    tableCaption: 'Überstunden und Gleitzeitsaldo pro {bucket}'
  },
  weekdays: {
    title: 'Wochentage',
    subtitle:
      'Durchschnittliche Ist-Stunden an normalen Arbeitstagen (ohne Abwesenheit und Feiertag) gegenüber dem Soll des Tages',
    average: 'Durchschnitt',
    target: 'Soll',
    days: 'Durchschnitt aus {count} Tagen',
    noDays: 'Keine normalen Arbeitstage',
    tableCaption: 'Durchschnittliche Ist-Stunden und Soll pro Wochentag'
  },
  bucket: {
    month: 'Monat',
    week: 'Woche',
    monthHeader: 'Monat',
    weekHeader: 'Woche'
  },
  table: {
    title: 'Alle Projekte',
    subtitle: 'Jedes Projekt mit Stunden im Zeitraum, archivierte eingeschlossen',
    project: 'Projekt',
    category: 'Kategorie',
    code: 'Empfänger',
    hours: 'Stunden',
    share: 'Anteil',
    days: 'Tage mit Stunden',
    first: 'Erster Tag',
    last: 'Letzter Tag',
    total: 'Summe',
    totalOf: 'Summe von {count} Projekten',
    search: 'Projekte suchen',
    allCategories: 'Alle Kategorien',
    categoryFilter: 'Kategorie',
    exportCsv: 'CSV exportieren',
    exported: 'Gespeichert als {file}',
    exportFailed: 'Die CSV-Datei konnte nicht gespeichert werden: {error}',
    fileName: 'Projekte {from} bis {to}.csv',
    archived: 'Archiviert',
    noMatch: 'Kein Projekt passt zum Filter.',
    sortBy: 'Sortieren nach: {column}',
    openProject: '{name} anzeigen'
  },
  csv: {
    hours: 'Stunden',
    share: 'Anteil (%)',
    archived: 'Archiviert',
    yes: 'ja'
  },
  panel: {
    hoursPerMonth: 'Stunden pro Monat',
    total: 'Summe im Zeitraum',
    share: 'Anteil an den Ist-Stunden',
    days: 'Tage mit Stunden',
    openInProjects: 'In Projekten öffnen',
    archived: 'Archiviertes Projekt'
  },
  empty: {
    title: 'Keine Ist-Stunden in diesem Zeitraum',
    text: 'Wähle einen anderen Zeitraum oder erfasse deine Zeiten in der Stundenerfassung.',
    futureTitle: 'Dieser Zeitraum hat noch nicht begonnen',
    futureText: 'Tage nach heute zählen nicht. Geh zurück zu heute, um deine Zahlen zu sehen.'
  },
  noCategory: 'Ohne Kategorie'
}
