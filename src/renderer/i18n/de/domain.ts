/**
 * German names of built-in things: kinds of a day, Austrian public holidays
 * (Austrian usage), built-in categories, undo steps, user-facing errors.
 */
import { SAP_COLUMN_TITLES } from '@shared/booking'
import type { Messages } from '../types'

export const days: Messages['days'] = {
  office: 'Büro',
  homeoffice: 'Homeoffice',
  businessTrip: 'Dienstreise',
  passiveTravel: 'Passive Reisezeit',
  training: 'Schulung',
  shortTime: 'Kurzarbeit',
  vacation: 'Urlaub',
  flextime: 'Zeitausgleich',
  doctor: 'Arztbesuch',
  sick: 'Krank',
  other: 'Sonstige Abwesenheit',
  otherShort: 'Sonstige',
  holiday: 'Feiertag'
}

export const holidays: Messages['holidays'] = {
  newYear: 'Neujahr',
  epiphany: 'Heilige Drei Könige',
  easterMonday: 'Ostermontag',
  labourDay: 'Staatsfeiertag',
  ascension: 'Christi Himmelfahrt',
  whitMonday: 'Pfingstmontag',
  corpusChristi: 'Fronleichnam',
  assumption: 'Mariä Himmelfahrt',
  nationalDay: 'Nationalfeiertag',
  allSaints: 'Allerheiligen',
  immaculateConception: 'Mariä Empfängnis',
  christmasEve: 'Heiliger Abend',
  christmas: 'Christtag',
  stStephen: 'Stefanitag',
  newYearsEve: 'Silvester'
}

export const categories: Messages['categories'] = {
  costCenter: 'Kostenstelle',
  development: 'Entwicklung',
  execution: 'Ausführung',
  offer: 'Angebote',
  other: 'Sonstiges'
}

export const undo: Messages['undo'] = {
  editDay: 'Tag bearbeiten',
  editTimes: 'Zeiten bearbeiten',
  setAbsence: 'Abwesenheit setzen',
  setAbsenceRange: 'Abwesenheit für mehrere Tage setzen',
  wholeDayAbsence: 'Ganztägige Abwesenheit statt Zeiten',
  clearAbsence: 'Abwesenheit entfernen',
  setWorkedHours: 'Ist-Stunden eintragen',
  clearOverride: 'Manuelle Stunden entfernen',
  manualCredit: 'Trotzdem anrechnen',
  manualCreditRemove: 'Von dir angerechnete Zeit zurücknehmen',
  editNote: 'Notiz bearbeiten',
  clearDay: 'Tag leeren',
  importDays: 'Tage importieren',
  importClockTimes: 'Zeiten importieren',
  importWorkbook: 'Excel-Arbeitsmappe importieren',
  importProjectList: 'Projektliste importieren',
  importSapBookings: 'SAP-Buchungen importieren',
  learnSapSpellings: 'Schreibweisen aus SAP-Dateien lernen',
  importSapStatements: 'SAP-Zeitnachweise übernehmen',
  sapTakeTimes: 'Zeiten aus SAP übernehmen',
  sapTakeAllTimes: 'Alle Zeiten aus SAP übernehmen',
  sapTakeValue: 'SAP-Wert übernehmen',
  sapTakeAllValues: 'Alle SAP-Werte übernehmen',
  sapConfirmManual: 'SAP hat deine angerechnete Zeit bestätigt',
  sapTakeKinds: 'Arten aus SAP übernehmen',
  sapTakeAbsence: 'Abwesenheit aus SAP übernehmen',
  sapTakeAllAbsences: 'Alle Abwesenheiten aus SAP übernehmen',
  sapTakeTransfer: 'Gleitzeit-Korrektur aus SAP übernehmen',
  sapCancelPayout: 'Monatliche Auszahlung aufheben (SAP-Prüfung)',
  sapRemoveCorrection: 'Doppelte Gleitzeit-Korrektur löschen',
  sapTakeStartValue: 'Gleitzeit-Startwert aus SAP übernehmen',
  sapTakeCarryOver: 'Urlaubsübertrag anpassen (SAP-Prüfung)',
  editProjectHours: 'Projektstunden bearbeiten',
  editProjectNote: 'Projektnotiz bearbeiten',
  clearProjectHours: 'Projektstunden entfernen',
  editWeekHours: 'Wochenstunden bearbeiten',
  editWeekNote: 'Wochennotiz bearbeiten',
  clearWeekHours: 'Wochenstunden entfernen',
  clearRow: 'Zeile leeren',
  removeRow: 'Zeile entfernen',
  swapRowProject: 'Projekt einer Zeile tauschen',
  mergeProjects: 'Projekte zusammenlegen',
  spreadMonthHours: 'Monatsstunden auf die Wochen verteilen',
  // Same wording as the row menu entries that record them.
  fillEveryDay: 'Rest jedes Tages auffüllen',
  fillAsWeekHours: 'Rest als Wochenstunden auffüllen',
  clearWeek: 'Woche leeren',
  addProject: 'Projekt hinzufügen',
  editProject: 'Projekt bearbeiten',
  deleteProject: 'Projekt löschen',
  changeSubPositions: 'Unterpositionen ändern',
  giveSubPositions: 'Projekten die Unterpositionen geben',
  addSubPositionToProjects: 'Unterposition bei Projekten anlegen',
  nameSubPositions: 'Unterpositionen benennen',
  addSubPositionKind: 'Unterpositionen-Liste hinzufügen',
  removeSubPositionKind: 'Unterpositionen-Liste entfernen',
  addCategory: 'Kategorie hinzufügen',
  editCategory: 'Kategorie bearbeiten',
  deleteCategory: 'Kategorie löschen',
  reorderCategories: 'Kategorien umsortieren',
  addHoliday: 'Feiertag hinzufügen',
  removeHoliday: 'Feiertag entfernen',
  resetHolidays: 'Feiertage zurücksetzen',
  changeHolidays: 'Freie Tage ändern',
  addCorrection: 'Korrektur hinzufügen',
  editCorrection: 'Korrektur bearbeiten',
  removeCorrection: 'Korrektur entfernen',
  markBooked: 'Als gebucht markieren',
  removeBooking: 'Buchung entfernen',
  editDocumentNo: 'Belegnummer',
  acceptBookingChanges: 'Geänderte Stunden übernehmen',
  changeSettings: 'Einstellungen ändern',
  editProfile: 'Profil bearbeiten',
  changeDisplay: 'Anzeige ändern',
  changeBooking: 'Buchungseinstellungen ändern',
  changeTimeRules: 'Zeitregeln ändern',
  changeFlextime: 'Gleitzeiteinstellungen ändern',
  skipPayout: 'Keine Auszahlung in diesem Monat',
  unskipPayout: 'Auszahlung in diesem Monat wieder abziehen',
  changeVacation: 'Urlaubseinstellungen ändern',
  changeTargets: 'Sollstunden ändern',
  importProjectsFile: 'Projekte aus Datei importieren',
  importTimesFile: 'Zeiten aus Datei importieren',
  importBookingsFile: 'SAP-Buchungen aus Datei importieren',
  deleteProjectsArea: 'Alle Projekte löschen',
  deleteTimesArea: 'Alle Zeiten löschen',
  deleteBookingsArea: 'Alle SAP-Buchungen löschen',
  deleteEverything: 'Alles löschen'
}

/** The column titles of SAP's own entry grid (the same as the copied header row). */
export const bookingColumns: Messages['bookingColumns'] = {
  name: 'Name',
  ...SAP_COLUMN_TITLES
}

export const errors: Messages['errors'] = {
  intervalEndBeforeStart: 'Ein Zeitraum darf nicht enden, bevor er beginnt.',
  subPositionNameMissing: 'Eine Unterposition braucht einen Namen.',
  subPositionEndingMissing: 'Die Unterposition „{name}“ braucht eine Endung.',
  subPositionEndingTwice: 'Die Endung {ending} kommt zweimal vor.',
  subPositionInUse: '„{name}“ hat Stunden oder Buchungen und kann nicht entfernt werden.',
  subPositionMissing: 'Die Unterposition, auf die die Stunden sollen, gehört nicht zum Projekt.',
  subPositionPrefixMissing: 'Gib ein, womit der Empfänger beginnt, z. B. AF.',
  subPositionPrefixTaken: '{prefix} steht schon bei „Unterpositionen für {kind}“.'
}
