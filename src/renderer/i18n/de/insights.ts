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
    homeOfficeDaysTip: 'Tage mit mindestens einem Homeoffice-Zeitraum und ohne Dienstreise',
    vacationDaysTip: 'Arbeitstage mit Urlaub (ein halber Tag zählt als einer)'
  },
  timeline: {
    title: 'Verlauf',
    perMonth: 'pro Monat',
    perWeek: 'pro Woche',
    infoMonths:
      'Pro Monat: Ist-Stunden nach Kategorie (der Strich auf jedem Balken ist das Soll), die Überstunden des Monats und der Gleitzeitsaldo an seinem Ende. Der Saldo bewegt sich auch durch Auszahlungen und Korrekturen, er ist also nicht einfach die Summe der Überstunden.',
    infoWeeks:
      'Pro Woche: Ist-Stunden nach Kategorie (der Strich auf jedem Balken ist das Soll), die Überstunden der Woche und der Gleitzeitsaldo an ihrem Ende. Der Saldo bewegt sich auch durch Auszahlungen und Korrekturen, er ist also nicht einfach die Summe der Überstunden.',
    worked: 'Ist-Stunden',
    target: 'Soll',
    rest: 'Rest, Kostenstelle',
    overtime: 'Überstunden',
    balance: 'Gleitzeitsaldo',
    tableCaption: 'Ist-Stunden nach Kategorie, Soll, Überstunden und Gleitzeitsaldo pro {bucket}'
  },
  days: {
    title: {
      year: 'Das Jahr in Tagen',
      month: 'Der Monat in Tagen',
      custom: 'Der Zeitraum in Tagen'
    },
    info: 'Ein Kästchen pro Arbeitstag, in der Farbe dessen, was der Tag war: weiß gearbeitet im Büro, ein Hauch Grün Homeoffice, apricot Dienstreise; blau Urlaub, violett Zeitausgleich, oliv Kurzarbeit, rosé Krank und Arztbesuch, grau Feiertage und Wochenenden. Halb grün: nur ein Teil der Arbeit war Homeoffice. Halb in einer anderen Farbe: ein Teil eines gearbeiteten Tages war abwesend. Ein Klick auf ein Kästchen öffnet den Tag in der Stundenerfassung.',
    workedHours: 'Gearbeitet {hours}',
    holidayNamed: 'Feiertag: {name}',
    noData: 'Nichts eingetragen',
    free: 'Kein Arbeitstag',
    future: 'Nach heute - noch nicht gezählt',
    legend: 'Arten der Tage',
    ofWhich: 'Davon:',
    office: 'Büro',
    officeTip: 'Gearbeitete Tage ohne Homeoffice und Dienstreise',
    businessTripTip:
      'Tage mit Dienstreise; zählen hier, auch wenn ein Teil des Tages Homeoffice war',
    away: 'Abwesend',
    sickOrDoctor: 'Krank / Arztbesuch',
    sickOrDoctorTip: 'Tage krank: {sick} · mit Arztbesuch: {doctor}',
    withPlace: '{worked} · {place}',
    homeOfficePart: 'teilweise Homeoffice',
    homePartNote: 'Halb grün: teilweise Homeoffice',
    homeOfficeTip:
      'Tage mit Homeoffice und ohne Dienstreise (davon {part} nur teilweise: halb grün, der Rest der Arbeit im Büro oder bei einer Schulung)',
    trainingTip: 'Tage mit einem Zeitraum Schulung oder einem ganzen Schulungstag',
    holidays: 'Feiertage',
    partNote: 'Halb gefüllt: ein Teil des Tages'
  },
  byCategory: {
    title: 'Nach Kategorie',
    info: 'Stunden und Anteil an den Ist-Stunden pro Kategorie. Ein Klick auf eine Kategorie zeigt in der Liste unten nur ihre Projekte; ein zweiter Klick zeigt wieder alle.',
    filterTip: 'Nur {category} in der Projektliste zeigen',
    filterOn: 'Projektliste: {category}',
    rest: 'Rest, Kostenstelle'
  },
  weekdays: {
    title: 'Wochentage',
    subtitle: 'Ø an Arbeitstagen',
    info: 'Durchschnittliche Ist-Stunden pro Wochentag an normalen Arbeitstagen (ohne Abwesenheit und Feiertag), gegenüber dem Soll dieses Wochentags.',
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
