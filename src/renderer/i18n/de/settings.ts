/** German texts of the Settings screen (Einstellungen), one block per section. */
import type { Messages } from '../types'

export const settings: Messages['settings'] = {
  sectionsLabel: 'Bereiche der Einstellungen',
  sections: {
    profile: 'Profil',
    workingTime: 'Arbeitszeit',
    timeRules: 'Zeitregeln',
    flextime: 'Gleitzeit',
    vacation: 'Urlaub',
    holidays: 'Feiertage',
    booking: 'SAP-Buchungsformat',
    subPositions: 'Unterpositionen',
    appearance: 'Darstellung',
    data: 'Daten',
    updates: 'Updates'
  },
  profile: {
    intro: 'Wer bucht. Diese Werte stehen in jeder Zeile der SAP-Buchungstabelle.',
    firstName: 'Vorname',
    lastName: 'Nachname',
    namesHint: 'Für den SAP-Buchungstext (siehe SAP-Buchungsformat).',
    personnelNo: 'Personalnummer',
    personnelNoHint: 'Deine SAP-Personalnummer.',
    personnelNoDigits: 'SAP-Personalnummern bestehen meist nur aus Ziffern - bitte prüfen.',
    costCenter: 'Kostenstelle',
    costCenterHint:
      'Deine eigene Kostenstelle - in SAP die „Sendende Kostenstelle“. Stunden ohne Projekt bleiben hier.',
    activityType: 'Leistungsart',
    activityTypeHint: 'Meist gleich wie die Kostenstelle.'
  },
  workingTime: {
    intro:
      'Deine Sollstunden pro Wochentag. Daraus ergeben sich das Soll jedes Tages, die Überstunden und der Gleitzeitsaldo.',
    perWeek: 'Pro Woche',
    targetOf: 'Sollstunden am {day}'
  },
  timeRules: {
    intro1: 'Diese Regeln bilden nach, wie das Zeiterfassungssystem deine Zeiten anrechnet.',
    intro2:
      'Es zählt nur Zeit innerhalb der Rahmenzeit. An Tagen mit Mindestpause wird eine Pause, die nicht im Pausenfenster gestempelt wurde, abgezogen - aber nur von der Arbeitszeit über der Schwelle.',
    intro3: 'Ändere sie nur, wenn die Auswertungen des Zeiterfassungssystems andere Zahlen zeigen.',
    frame: 'Rahmenzeit',
    frameStart: 'Zählt ab',
    frameStartHint: 'Arbeit vor dieser Uhrzeit wird nicht angerechnet.',
    frameEnd: 'Zählt bis',
    frameEndHint: 'Arbeit nach dieser Uhrzeit wird nicht angerechnet.',
    limitOn: 'Grenze',
    noLimit: 'Keine Grenze',
    breaks: 'Pausen',
    minBreak: 'Mindestpause pro Wochentag',
    minBreakHint: 'In Minuten. 0 heißt: an diesem Tag ist keine Pause vorgeschrieben.',
    minBreakOf: 'Mindestpause am {day} in Minuten',
    breakAfter: 'Pause gilt ab',
    breakAfterHint:
      'Stunden Arbeit. Eine fehlende Pause wird nur von der Arbeitszeit darüber abgezogen.',
    window: 'Pausenfenster',
    windowFrom: 'Pausenfenster von',
    windowTo: 'Pausenfenster bis',
    windowHint: 'Nur Lücken zwischen Zeiträumen innerhalb dieses Fensters zählen als Pause.',
    problems: {
      frameOrder: 'Die Rahmenzeit muss nach ihrem Beginn enden - nicht gespeichert.',
      windowOrder: 'Das Pausenfenster muss nach seinem Beginn enden - nicht gespeichert.',
      breakRange: '0 bis 240 Minuten eingeben - nicht gespeichert.',
      breakAfterRange: '0 bis 16 Stunden eingeben - nicht gespeichert.',
      coreOrder: 'Eine Kernzeit muss nach ihrem Beginn enden - nicht gespeichert.',
      coreOverlap:
        'Die Kernzeiten eines Tages dürfen sich nicht überschneiden - nicht gespeichert.',
      coreCount: 'Höchstens 3 Kernzeiten pro Tag - nicht gespeichert.'
    },
    core: 'Kernzeit',
    coreHint:
      'Nur zur Information: Ein Tag, dessen Zeiten einen Teil der Kernzeit offen lassen, bekommt in der Stundenerfassung einen leisen Hinweis. Hier wird nichts abgezogen oder gezählt.',
    coreNone: 'Keine Kernzeit',
    coreFrom: 'Kernzeit {window} am {day}: Beginn',
    coreTo: 'Kernzeit {window} am {day}: Ende',
    coreRemove: 'Kernzeit {window} am {day} entfernen',
    coreAdd: 'Kernzeit am {day} hinzufügen ({window})',
    coreFull: 'Am {day} kann keine weitere Kernzeit hinzugefügt werden',
    example: 'Beispiel mit diesen Regeln',
    exampleLine: '{day} {start} – {end} ohne Pause → {hours} h angerechnet',
    exampleClocked: '{duration} gestempelt',
    exampleFrameCut: '{minutes} außerhalb der Rahmenzeit',
    exampleBreak: '{minutes} fehlende Pause abgezogen',
    exampleNothing: 'nichts abgezogen',
    reset: 'Auf Standard zurücksetzen',
    resetTitle: 'Zeitregeln zurücksetzen?',
    resetMessage:
      'Rahmenzeit 06:45 – 19:00, 30 Minuten Pause Montag bis Donnerstag nach 6 Stunden Arbeit, Pausenfenster 11:30 – 13:30, Kernzeit Montag bis Donnerstag 08:30 – 11:30 und 13:30 – 16:00, Freitag 08:30 – 12:00. Du kannst das rückgängig machen.',
    resetConfirm: 'Zurücksetzen'
  },
  flextime: {
    intro:
      'Dein Gleitzeitsaldo: der Startsaldo plus die Überstunden jedes Tages ab dem Startdatum, plus Korrekturen.',
    startBalance: 'Startsaldo',
    startBalanceHint:
      'Saldo zu Beginn des Startdatums, wie in der Auswertung des Zeiterfassungssystems. Darf negativ sein.',
    startDate: 'Startdatum',
    startDateHint: 'Tage vor diesem Datum zählen für den Saldo nicht.',
    current: 'Saldo heute',
    corrections: 'Korrekturen',
    correctionsHint:
      'Auszahlungen oder Korrekturen durch die Personalabteilung. Positive Stunden erhöhen den Saldo, negative verringern ihn.',
    payouts: 'Monatliche Auszahlung',
    payoutsHint:
      'Stunden, die am Ende jedes Monats vom Gleitzeitsaldo abgezogen werden – wie die „Umbuchung“ im SAP-Zeitnachweis. Die Regelung ist je Mitarbeiter verschieden. Eine Zeile gilt ab ihrem Monat bis zur nächsten Zeile; 0 h beendet die Auszahlung.',
    payoutsEmpty: 'Keine monatliche Auszahlung.',
    payoutFrom: 'Ab',
    payoutHours: 'Stunden',
    payoutMonthOf: 'Monat, ab dem die Auszahlung gilt',
    payoutYearOf: 'Jahr, ab dem die Auszahlung gilt',
    payoutHoursOf: 'Ausgezahlte Stunden pro Monat',
    payoutPerMonth: 'pro Monat',
    payoutAdd: 'Zeile hinzufügen',
    payoutRemove: 'Zeile entfernen',
    payoutSummary: 'Ab {month} werden am Ende jedes Monats {hours} h vom Gleitzeitkonto abgezogen.',
    payoutSummaryStop: 'Ab {month} wird nichts mehr abgezogen.',
    skipsTitle: 'Monate ohne Auszahlung',
    skipsHint:
      'Am Ende dieser Monate wird nichts abgezogen. Einen Monat kannst du auch in der Stundenerfassung markieren, im Bereich mit den Zahlen des Monats.',
    skipsEmpty: 'Keine.',
    skipNotDeducted: '{hours} h nicht abgezogen',
    skipNoPayout: 'Für diesen Monat ist keine Auszahlung eingestellt',
    skipMonthOf: 'Monat ohne Auszahlung',
    skipYearOf: 'Jahr des Monats ohne Auszahlung',
    skipAdd: 'Monat hinzufügen',
    skipRemove: '{month} entfernen: doch ausgezahlt'
  },
  vacation: {
    intro:
      'Dein Urlaubskonto pro Urlaubsjahr: Anspruch plus Übertrag und Korrekturen, minus verbrauchte und geplante Urlaubsstunden.',
    entitlement: 'Anspruch pro Jahr',
    entitlementHint: 'In Stunden, wie in deiner Auswertung.',
    carryOver: 'Übertrag',
    carryOverHint:
      'Stunden, die aus dem vorigen Urlaubsjahr übertragen wurden. Darf negativ sein. Die SAP-Prüfung kann den richtigen Wert setzen.',
    carryOverOf: 'Übertrag in {year}',
    yearStart: 'Urlaubsjahr beginnt am',
    yearStartDay: 'Tag',
    yearStartMonth: 'Monat',
    yearStartHint:
      'An diesem Tag bekommst du jedes Jahr deinen Jahresanspruch. Das ist je Mitarbeiter verschieden - meist der Tag deines Eintritts.',
    yearStartConfirmTitle: 'Beginn des Urlaubsjahres ändern?',
    yearStartConfirmText:
      'Deine Übertragswerte bleiben unter ihrem Jahr, gehören dann aber zu anders geschnittenen Urlaubsjahren. Prüfe sie danach - die SAP-Prüfung kann den richtigen setzen. Du kannst es rückgängig machen.',
    yearStartConfirm: 'Beginn ändern',
    corrections: 'Korrekturen',
    correctionsHint:
      'Zusätzliche Stunden oder Korrekturen durch die Personalabteilung. Positive Stunden zählen zum Urlaubsjahr ihres Datums dazu, negative ab.',
    summary: 'Urlaubsjahr {year}',
    figures: {
      entitlement: 'Anspruch',
      carryOver: 'Übertrag',
      corrections: 'Korrekturen',
      taken: 'Verbraucht',
      planned: 'Geplant',
      remaining: 'Rest'
    },
    takenTip: 'Urlaubsstunden bis heute',
    plannedTip: 'Urlaubsstunden nach heute'
  },
  adjustments: {
    date: 'Datum',
    hours: 'Stunden',
    note: 'Notiz',
    notePlaceholder: 'z. B. Auszahlung',
    add: 'Korrektur hinzufügen',
    remove: 'Korrektur entfernen',
    empty: 'Noch keine Korrekturen.',
    dateOf: 'Datum der Korrektur',
    hoursOf: 'Stunden der Korrektur (Minus zieht ab)',
    noteOf: 'Notiz zur Korrektur'
  },
  booking: {
    intro:
      'Wie die SAP-Buchungstabelle aussieht und was „Für SAP kopieren“ in die Zwischenablage legt.',
    template: 'Buchungstext',
    templateHint:
      'Platzhalter: {lastName} Nachname, {firstName} Vorname, {period} der gebuchte Zeitraum, in der unten gewählten Sprache des Zeitraums (z. B. „{example}“).',
    unknownPlaceholders: 'Unbekannte Platzhalter: {list}. Sie stünden genau so in jeder SAP-Zeile.',
    templateMissing: 'Der Buchungstext darf nicht leer sein.',
    preview: 'Sieht so aus: {text}',
    appendNote:
      'Bei manchen Kategorien kommt „ - Projektname“ dazu (siehe „Projektname im Buchungstext“ weiter unten).',
    appendTitle: 'Projektname im Buchungstext',
    appendHint:
      'Mehrere Posten auf einem Empfänger - Besprechungen, Schulung, ... auf deiner Kostenstelle - unterscheidet SAP nur am Text. Bei den hier angehakten Kategorien kommt „ - Projektname“ an den Buchungstext. Auch der Import der SAP-Buchungen nutzt das, um das richtige Projekt zu finden.',
    appendFor: 'Projektnamen anhängen bei:',
    appendExample: 'Beispiel: {text}',
    appendNone: 'Keine Kategorie angehakt: Buchungstexte bekommen keinen Projektnamen.',
    periodLanguage: 'Sprache des Zeitraums',
    periodLanguageHint: 'Monatsnamen im Buchungstext; unabhängig von der Sprache der App.',
    decimal: 'Dezimaltrennzeichen',
    decimalHint: 'Für die Stunden in der kopierten Tabelle.',
    comma: 'Komma (8,5)',
    point: 'Punkt (8.5)',
    columns: 'Spalten von „Für SAP kopieren“',
    columnsHint:
      'Jede kopierte Zeile hat die sieben Spalten von SAP in SAP-Reihenfolge und passt so direkt in die SAP-Eingabetabelle. Eine abgewählte Spalte bleibt eine leere Zelle - die anderen Spalten verrutschen nicht. Der Projektname steht in der Buchungstabelle, wird aber nicht kopiert. Mindestens eine Spalte bleibt ausgewählt.',
    headerRow: 'Kopfzeile mitkopieren (Spaltennamen von SAP)',
    columnOff: '(leer)',
    copyPreview: 'Eine kopierte Zeile',
    sampleProject: 'Anlage Alpha'
  },
  appearance: {
    theme: 'Farbschema',
    language: 'Sprache',
    languageHint:
      'Gilt für die ganze App. Der SAP-Buchungstext hat eine eigene Einstellung (SAP-Buchungsformat).',
    weekends: 'Wochenende anzeigen',
    weekendsHint: 'Samstag und Sonntag in der Stundenerfassung auch ohne Daten.'
  },
  data: {
    location: 'Wo deine Daten liegen',
    locationHint:
      'Alle Daten liegen als JSON-Dateien in diesem Ordner. Jede Änderung wird innerhalb einer Sekunde automatisch gespeichert.',
    openFolder: 'Ordner öffnen',
    moveFolder: 'Datenordner verschieben...',
    moveHint:
      'Wähle einen neuen Ordner. Enthält er schon TimeLedger-Daten, werden ab dann diese verwendet; ist er leer, werden deine Dateien dorthin kopiert; ein Ordner mit anderen Dateien wird abgelehnt. Der alte Ordner wird nie gelöscht.',
    moveConfirmTitle: 'Datenordner verschieben?',
    moveConfirmMessage:
      'Als Nächstes wählst du den neuen Ordner. Enthält er schon TimeLedger-Daten, werden diese statt der aktuellen verwendet; ist er leer, werden deine Dateien dorthin kopiert; ein Ordner mit anderen Dateien wird abgelehnt. Der alte Ordner bleibt unverändert.',
    moveConfirm: 'Ordner wählen',
    moved: 'Datenordner geändert: {path}',
    previewOnly:
      'In der Browser-Vorschau nicht verfügbar - die Desktop-App speichert deine Daten in einem Ordner.',
    previewFolder: '(Browser-Vorschau - Demodaten, kein Ordner)',
    backupPreviewOnly:
      '„Jetzt sichern“ ist in der Browser-Vorschau nicht verfügbar - es gibt keinen Datenordner für die Sicherung. Exportieren und Importieren funktionieren.',
    backups: 'Sicherungen',
    backupsHint:
      'Die App legt bei jedem Start eine Sicherung an. Eine Sicherungsdatei enthält alles und lässt sich auf einem anderen Computer importieren.',
    backupNow: 'Jetzt sichern',
    backupDone: 'Sicherung angelegt: {path}',
    exportFile: 'Alles in eine Datei exportieren...',
    exported: 'Exportiert nach {path}',
    importFile: 'Aus einer Sicherungsdatei importieren...',
    importTitle: 'Alle Daten durch diese Sicherung ersetzen?',
    importIntro:
      'Alle aktuellen Daten werden durch den Inhalt der Datei ersetzt. Vorher wird eine Sicherung des Datenordners angelegt (in seinem Ordner „backups“); in der App selbst kann das nicht rückgängig gemacht werden.',
    importName: 'Person',
    importProjects: 'Projekte',
    importProjectsValue: '{count} ({archived} archiviert)',
    importDays: 'Tage mit Daten',
    importPeriod: 'Zeitraum',
    importBookings: 'SAP-Buchungen',
    importConfirm: 'Alle Daten ersetzen',
    imported: 'Sicherung importiert.',
    backupErrors: {
      notABackup: 'Diese Datei ist keine TimeLedger-Sicherung.',
      newerVersion:
        'Diese Sicherung stammt von einer neueren TimeLedger-Version. Bitte aktualisiere zuerst TimeLedger.',
      damaged: 'Diese Sicherungsdatei ist beschädigt und kann nicht importiert werden.',
      invalid:
        'Diese Sicherungsdatei enthält einen Wert, den TimeLedger nie schreibt, bei: {place}. Es wurde nichts importiert.'
    },
    nothing: '-',
    version: 'App-Version',
    demo: 'Demodaten',
    demoHint: 'Nur in der Entwicklung: ersetzt alle Daten durch erfundene Demodaten.',
    demoLoad: 'Demodaten laden',
    demoTitle: 'Alle Daten durch Demodaten ersetzen?',
    demoMessage:
      'Alles wird durch erfundene Demodaten ersetzt. Das kann in der App nicht rückgängig gemacht werden.',
    demoConfirm: 'Demodaten laden',
    demoLoaded: 'Demodaten geladen.'
  }
}
