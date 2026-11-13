/** German texts of the app shell (glossary: docs/features/languages.md). */
import type { Messages } from '../types'

export const shell: Messages['shell'] = {
  views: {
    timesheet: 'Stundenerfassung',
    booking: 'SAP-Buchung',
    insights: 'Auswertung',
    projects: 'Projekte',
    import: 'Import',
    settings: 'Einstellungen',
    gallery: 'UI-Galerie'
  },
  mainNavigation: 'Hauptnavigation',
  loading: 'Daten werden geladen...',
  loadErrorTitle: 'TimeLedger konnte deine Daten nicht laden',
  loadErrorUnknown: 'Unbekannter Fehler.',
  loadErrorHint:
    'Deine Dateien wurden nicht verändert. Versuch es noch einmal; wenn es weiter fehlschlägt, prüf den Datenordner.',
  tryAgain: 'Erneut versuchen',
  viewErrorTitle: '{view}: Es ist ein Problem aufgetreten',
  viewErrorText: 'Deine Daten sind sicher - betroffen ist nur diese Ansicht. Meldung: {message}',
  reloadView: 'Ansicht neu laden',
  corruptTitle: 'Einige Datendateien konnten nicht gelesen werden',
  corruptText:
    '{files} - jede wurde umbenannt (aufbewahrt als "*.corrupt-...") und durch Standardwerte ersetzt. Stell in den Einstellungen eine Sicherung wieder her, falls Daten fehlen.',
  demoData: 'Demodaten',
  demoDataTip: 'Browser-Vorschau: Demodaten, nur in diesem Browser gespeichert',
  undoAction: 'Rückgängig: {action}',
  nothingToUndo: 'Nichts rückgängig zu machen',
  redoAction: 'Wiederholen: {action}',
  nothingToRedo: 'Nichts zu wiederholen',
  themeLabel: 'Design: {current} (Klick für {next})',
  themes: { system: 'System', light: 'Hell', dark: 'Dunkel' },
  languageLabel: 'Sprache: {current}',
  languageSystem: 'System ({language})',
  expandSidebar: 'Seitenleiste ausklappen',
  collapseSidebar: 'Seitenleiste einklappen',
  flextime: 'Gleitzeit',
  flextimeTip: 'Gleitzeitsaldo am Ende des heutigen Tages',
  vacation: 'Urlaub',
  vacationTip: 'Resturlaub in diesem Jahr (genommene und geplante Tage abgezogen)',
  vacationDaysTip:
    'Etwa {days} Tage übrig in diesem Jahr (1 Tag = {dayHours} h), geplante Tage eingerechnet',
  placeholders: {
    booking:
      'SAP-Buchung für einen Zeitraum vorbereiten, im SAP-Format kopieren und als erfasst markieren.',
    insights:
      'Summen, Verläufe, Gleitzeit und Urlaub über die Zeit, und wohin deine Stunden gehen.',
    projects:
      'Projekte und Kategorien verwalten: SAP-Codes, angeheftete Projekte, Abgeschlossenes archivieren.',
    import:
      'Zeiten aus dem Zeiterfassungssystem (Einfügen) und aus der alten Excel-Arbeitsmappe übernehmen.',
    settings: 'Profil, Wochenstunden, Zeitregeln, Salden, Buchungsformat, Anzeige und Datenordner.'
  }
}
