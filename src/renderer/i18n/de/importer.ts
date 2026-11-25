/** German texts of the Import screen (glossary: docs/features/languages.md). */
import type { Messages } from '../types'

export const importer: Messages['importer'] = {
  sourcesLabel: 'Was importieren',
  sources: {
    gfos: 'Zeiten aus GFOS',
    sapStatements: 'SAP-Zeitnachweise',
    sapBookings: 'SAP-Buchungen',
    projectList: 'Projektliste',
    excel: 'Alte Excel-Arbeitsmappe'
  },
  backupHint: 'Du willst eine Sicherung wiederherstellen? Das geht unter Einstellungen > Daten.',
  backupLink: 'Einstellungen > Daten öffnen',
  openTimesheet: 'In der Stundenerfassung öffnen',
  undo: 'Rückgängig',
  gfos: {
    zoneTitle: 'Zeiten aus GFOS einfügen',
    zoneSteps: 'Markiere in GFOS die Buchungstabelle und kopiere sie. Füge sie dann hier ein:',
    press: 'Drück',
    or: 'oder',
    pasteButton: 'Aus der Zwischenablage einfügen',
    typeInstead: 'Stattdessen in ein Textfeld einfügen',
    textLabel: 'Kopierter Text aus GFOS',
    textPlaceholder: 'Zeilen aus GFOS hier einfügen oder eintippen',
    clipboardFailed:
      'Die Zwischenablage konnte nicht gelesen werden. Drück hier Strg+V oder nutze das Textfeld.',
    clipboardEmpty: 'Die Zwischenablage ist leer. Kopiere zuerst die Tabelle in GFOS.',
    pastedLines: 'Eingefügter Text: {count} Zeilen',
    pastedLinesOne: 'Eingefügter Text: 1 Zeile',
    editText: 'Text bearbeiten',
    hideText: 'Text ausblenden',
    clear: 'Leeren',
    summaryDays: '{count} Tage gefunden',
    summaryDaysOne: '1 Tag gefunden',
    summaryNew: '{count} neu',
    summaryChanged: '{count} geändert',
    summarySame: '{count} unverändert',
    summaryInvalid: '{count} mit Fehler',
    summarySkipped: '{count} Zeilen übersprungen',
    summarySkippedOne: '1 Zeile übersprungen',
    tableLabel: 'Im eingefügten Text gefundene Tage',
    selectAll: 'Alle Tage auswählen',
    selectDay: '{date} schreiben',
    columns: { day: 'Tag', status: 'Status', stored: 'Jetzt gespeichert', fromGfos: 'Aus GFOS' },
    status: {
      new: 'Neu',
      changed: 'Ändert gespeicherte Zeiten',
      same: 'Unverändert',
      invalid: 'Ende vor Beginn'
    },
    changedTip:
      'Beim Schreiben werden die jetzt gespeicherten Zeiten dieses Tages ersetzt, auch von Hand korrigierte.',
    invalidTip:
      'Ein Zeitraum endet, bevor er beginnt. Korrigiere ihn in GFOS oder trag den Tag von Hand ein.',
    none: 'keine',
    open: 'offen',
    openTip: 'Noch eingestempelt: Der Zeitraum hat noch keine Endzeit.',
    showSame: '{count} unveränderte Tage anzeigen',
    showSameOne: '1 unveränderten Tag anzeigen',
    hideSame: 'Unveränderte Tage ausblenden',
    showSkipped: 'Übersprungene Zeilen anzeigen',
    hideSkipped: 'Übersprungene Zeilen ausblenden',
    skippedLine: 'Zeile {line}',
    skipReasons: {
      noDate: 'kein Datum gefunden',
      invalidDate: 'das Datum gibt es nicht',
      noClockTime: 'keine Uhrzeit gefunden',
      invalidClockTime: 'die Uhrzeit gibt es nicht'
    },
    nothingTitle: 'Keine Zeiten erkannt',
    nothingText:
      'Der eingefügte Text enthält keine Zeile mit Datum und Uhrzeit. Kopiere die Buchungstabelle in GFOS, mit einer Zeile pro Zeitraum. Eine gültige Zeile sieht so aus:',
    apply: '{count} Tage schreiben',
    applyOne: '1 Tag schreiben',
    applyNone: 'Nichts ausgewählt',
    applied: '{count} Tage geschrieben',
    appliedOne: '1 Tag geschrieben',
    appliedBannerDays: 'Zeiten für {dates} geschrieben.',
    appliedBannerCount: 'Zeiten für {count} Tage im Zeitraum {range} geschrieben.'
  },
  excel: {
    title: 'Alte Excel-Arbeitsmappe importieren',
    intro:
      'Übernimmt Projekte, Zeiten, Projektstunden, Urlaubs- und Zeitausgleichstage, Feiertage, dein Profil und den Gleitzeit-Startsaldo aus der Arbeitsmappe, die du vor TimeLedger verwendet hast. Du siehst alles, bevor etwas geschrieben wird.',
    choose: 'Excel-Datei auswählen...',
    chooseOther: 'Andere Datei auswählen',
    reading: 'Arbeitsmappe wird gelesen...',
    errors: {
      notAWorkbook: 'Diese Datei konnte nicht als Excel-Arbeitsmappe (.xlsx) gelesen werden.',
      noHoursSheet:
        'Diese Arbeitsmappe hat kein Blatt namens „Stunden“. Wähle die Arbeitsmappe, in der du deine Stunden erfasst hast.',
      other: 'Die Arbeitsmappe konnte nicht gelesen werden: {error}'
    },
    fileLine: '{file} - {year}',
    rows: {
      period: 'Zeitraum',
      projects: 'Projekte',
      days: 'Tage',
      hours: 'In der Arbeitsmappe',
      holidays: 'Feiertage',
      profile: 'Profil',
      flextime: 'Gleitzeit-Start'
    },
    projectsValue: '{new} neu, {existing} schon vorhanden',
    projectsCategory: '{category}: {new} neu, {existing} schon vorhanden',
    showNewProjects: 'Neue Projekte anzeigen',
    hideNewProjects: 'Neue Projekte ausblenden',
    archived: 'archiviert',
    noCode: 'noch kein Empfänger',
    categoryRecreated: 'Die Kategorie „{category}“ gibt es nicht mehr; sie wird wieder angelegt.',
    daysValue: '{new} neu, {existing} schon mit Daten',
    existingDaysLabel: 'Tage, die schon Daten haben',
    keepDays: 'Meine Tage behalten',
    replaceDays: 'Durch Excel ersetzen',
    hoursValue: '{hours} h auf Projekten, Urlaubstage: {vacation}, Zeitausgleichstage: {flextime}',
    holidaysValue: '{count} neu',
    holidaysNone: 'alle schon vorhanden',
    profileFills: 'Ergänzt: {fields}',
    profileNothing: 'nichts zu ergänzen',
    replaceProfile: 'Meine Profildaten ersetzen ({fields})',
    profileFields: {
      firstName: 'Vorname',
      lastName: 'Nachname',
      personnelNo: 'Personalnummer',
      costCenter: 'Kostenstelle',
      activityType: 'Leistungsart'
    },
    flextimeNone: 'nicht in der Arbeitsmappe',
    flextimeSet: 'Startsaldo auf {hours} h am {date} setzen',
    flextimeCurrent: 'Jetzt: {hours} h ab {date}',
    warningsTitle: 'Nicht alles konnte gelesen werden',
    warningsMore: 'Alle {count} anzeigen',
    warnings: {
      unknownMarker: '{date}: unbekannte Markierung „{marker}“, der Tag wurde ohne sie gelesen.',
      hoursWithoutProject:
        'Spalte {column}: Stunden an {days} Tagen, aber die Spalte hat keinen Projektnamen. Übersprungen.',
      endBeforeStart: '{date}: Ein Zeitraum endet, bevor er beginnt. Übersprungen.',
      endWithoutStart: '{date}: Endzeit ohne Beginn. Übersprungen.',
      unreadableTime: '{date}: Zelle {cell} ist keine Uhrzeit. Übersprungen.'
    },
    apply: '{count} Tage importieren',
    applyOne: '1 Tag importieren',
    applyNoDays: 'Importieren',
    nothingToDo: 'Alles aus dieser Arbeitsmappe ist schon in TimeLedger.',
    applied: 'Arbeitsmappe importiert: {days} Tage, {projects} neue Projekte',
    appliedBanner: 'Arbeitsmappe importiert ({range}).'
  }
}
