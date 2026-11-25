/** German texts of the SAP time statement check (glossary: docs/features/languages.md). */
import type { Messages } from '../types'

export const sapCheck: Messages['sapCheck'] = {
  title: 'SAP-Zeitnachweis prüfen',
  intro:
    'Am Monatsende schickt SAP einen Zeitnachweis (eine Textdatei, „Zeitnachweisliste“). TimeLedger vergleicht ihn Tag für Tag mit deinen Daten: wo SAP mehr oder weniger angerechnet hat, welche Zeiten abweichen, und die Salden. Es ändert sich nichts, solange du keine Korrektur anklickst.',
  privacy:
    'Gelesen werden nur die Auswertungszeiträume, die Zeiten und die Werte. Name und Personalnummer werden ignoriert, und aus dem Zeitnachweis wird nichts gespeichert, was du nicht übernimmst.',
  choose: 'Textdatei wählen...',
  loadExample: 'Beispiel laden',
  exampleHint: 'Browser-Vorschau: ein erfundener Zeitnachweis des Vormonats.',
  reading: 'Zeitnachweis wird gelesen...',
  pasteInstead: 'Stattdessen Text einfügen',
  hidePaste: 'Textfeld ausblenden',
  pasteLabel: 'Text des SAP-Zeitnachweises',
  pastePlaceholder:
    'Füge hier den ganzen Zeitnachweis ein, mit dem Seitenkopf samt „Auswertungszeitraum“.',
  check: 'Prüfen',
  errors: {
    unreadableFile: 'Diese Datei konnte nicht gelesen werden.',
    other: 'Der Zeitnachweis konnte nicht gelesen werden: {error}'
  },
  sourceFile: '{file}',
  sourcePasted: 'Eingefügter Text',
  periodsCount: '{count} Zeiträume',
  periodsOne: '1 Zeitraum',
  chooseOther: 'Anderen Zeitnachweis prüfen',
  close: 'Schließen',
  nothingTitle: 'Kein Zeitnachweis erkannt',
  nothingText:
    'Im Text steht kein Auswertungszeitraum mit Tagen. Wähle oder kopiere den ganzen Zeitnachweis so, wie SAP ihn schickt, mit dem Seitenkopf.',
  period: {
    checked: '{count} Tage geprüft',
    checkedOne: '1 Tag geprüft',
    agree: '{count} stimmen überein',
    differences: '{count} Abweichungen',
    differenceOne: '1 Abweichung',
    fixed: '{count} behoben',
    kindOnlyOfficeHome: '{count} nur Büro/Homeoffice anders',
    kindOnly: '{count} nur die Art eines Zeitraums anders',
    allAgree: '{count} Tage geprüft, alles stimmt mit TimeLedger überein.',
    noAppData: 'TimeLedger hat für diesen Zeitraum keine Daten, er wurde nicht geprüft.',
    before: '{count} Tage vor deinem ersten Eintrag in TimeLedger wurden nicht geprüft ({range}).',
    beforeOne: '1 Tag vor deinem ersten Eintrag in TimeLedger wurde nicht geprüft ({range}).',
    notListed:
      '{count} Tage mit Daten in TimeLedger liegen außerhalb der Tage im Zeitnachweis und wurden nicht geprüft ({range}).',
    notListedOne:
      '1 Tag mit Daten in TimeLedger liegt außerhalb der Tage im Zeitnachweis und wurde nicht geprüft ({range}).',
    takeAllTimes: 'Alle Zeiten aus SAP übernehmen ({count} Tage)',
    takeAllAbsences: 'Alle Abwesenheiten aus SAP übernehmen ({count} Tage)'
  },
  columns: {
    day: 'Tag',
    what: 'Was abweicht',
    app: 'TimeLedger',
    sap: 'SAP',
    difference: 'Differenz',
    action: 'Korrektur'
  },
  figure: {
    credited: 'Angerechnete Zeit',
    flextime: 'Gleitzeit-Änderung'
  },
  kindOnly: {
    titleOfficeHome:
      '{count} Tage unterscheiden sich nur bei Büro/Homeoffice. Zeiten und angerechnete Zeit stimmen.',
    titleOfficeHomeOne:
      '1 Tag unterscheidet sich nur bei Büro/Homeoffice. Zeiten und angerechnete Zeit stimmen.',
    title:
      '{count} Tage unterscheiden sich nur in der Art eines Zeitraums (z. B. Arztbesuch). Zeiten und angerechnete Zeit stimmen.',
    titleOne:
      '1 Tag unterscheidet sich nur in der Art eines Zeitraums (z. B. Arztbesuch). Zeiten und angerechnete Zeit stimmen.',
    take: 'Arten aus SAP übernehmen',
    takeTip:
      'Ändert nur die Art (Büro, Homeoffice, Dienstreise, Arztbesuch) dieser Zeiträume auf das, was SAP zeigt. Zeiten, Notizen und Projektstunden bleiben. Du kannst das rückgängig machen.',
    show: 'Tage zeigen',
    hide: 'Tage ausblenden',
    item: '{range}: in SAP {sap} statt {app}'
  },
  agreesNow: 'Stimmt jetzt',
  openDay: '{day} in der Stundenerfassung öffnen',
  fix: {
    takeTimes: 'Zeiten aus SAP übernehmen',
    takeValue: 'SAP-Wert übernehmen',
    takeAbsence: 'Abwesenheit aus SAP übernehmen',
    takeTransfer: 'Als Gleitzeit-Korrektur übernehmen'
  },
  fixTip: {
    takeTimes:
      'Ersetzt die Zeiten dieses Tages durch die aus SAP. Projektstunden bleiben. Lässt sich rückgängig machen.',
    takeValue:
      'TimeLedger rechnet dann an diesem Tag {hours} h Ist an, wie SAP (im Tag als „Aus SAP-Zeitnachweis übernommen“). Projektstunden bleiben; sind es mehr, zeigt der Tag „zu viel“. Lässt sich rückgängig machen.',
    takeAbsence:
      'Trägt diesen Tag ganztägig als {kind} ein, wie SAP ihn zeigt. Projektstunden und Notiz bleiben. Lässt sich rückgängig machen.'
  },
  done: {
    takeTimes: 'Zeiten vom {day} aus SAP übernommen',
    takeAllTimes: 'Zeiten von {count} Tagen aus SAP übernommen',
    takeValue: '{day}: SAP-Wert übernommen',
    takeKinds: 'Arten von {count} Tagen aus SAP übernommen',
    takeKindsOne: '{day}: Arten aus SAP übernommen',
    takeAbsence: '{day}: {kind} aus SAP übernommen',
    takeAllAbsences: 'Abwesenheiten von {count} Tagen aus SAP übernommen',
    takeTransfer: 'Gleitzeit-Korrektur von {hours} h am {day} eingetragen',
    cancelPayout: '{month}: keine Auszahlung in diesem Monat',
    removeCorrection: 'Gleitzeit-Korrektur vom {day} gelöscht',
    takeStartValue: 'Gleitzeit beginnt jetzt am {day} mit {hours} h',
    adjustCarryOver: 'Übertrag in das Urlaubsjahr {year} ist jetzt {hours} h'
  },
  noFix: {
    absenceConflict:
      'In TimeLedger ist hier eine ganztägige Abwesenheit eingetragen. Öffne den Tag und entscheide dort.',
    noStampings: 'SAP zeigt für diesen Tag keine Zeiten. Öffne den Tag und trag ein, was er war.',
    negative:
      'SAP rechnet weniger an, als die Abwesenheit in TimeLedger abdeckt. Öffne den Tag und prüf die Abwesenheit.',
    dayKind: 'Öffne den Tag und trag ein, was er war.',
    target: 'Die Sollstunden weichen ab. Prüf die Sollstunden unter Einstellungen > Zeitregeln.',
    coreTime: 'SAP zieht hier die Kernzeitverletzung ab. TimeLedger zieht sie nicht ab.',
    openDay: 'Öffne den Tag und prüf ihn.'
  },
  diffs: {
    extraInSap: 'In SAP steht ein weiterer Zeitraum {range}',
    extraInSapKind: 'In SAP steht ein weiterer Zeitraum {range} ({kind})',
    extraInApp: 'In TimeLedger steht ein Zeitraum {range}, den SAP nicht hat',
    times: 'Zeitraum {app} steht in SAP als {sap}',
    intervalKind: '{range} ist in SAP {sap}, in TimeLedger {app}',
    missingTimes: 'In TimeLedger fehlen die Zeiten ({ranges})',
    notInSap: 'SAP hat für diesen Tag keine Zeiten (TimeLedger: {ranges})',
    emptyInApp: 'In TimeLedger ist für diesen Tag nichts eingetragen',
    dayKind: 'SAP: {sap}, TimeLedger: {app}',
    creditedLess: 'SAP hat {hours} h weniger angerechnet',
    creditedMore: 'SAP hat {hours} h mehr angerechnet',
    flextimeLower: 'Die Gleitzeit-Änderung ist in SAP um {hours} h niedriger',
    flextimeHigher: 'Die Gleitzeit-Änderung ist in SAP um {hours} h höher',
    transferNote: '(ohne die Umbuchung von {hours} h an diesem Tag)',
    target: 'Soll: {sap} h in SAP, {app} h in TimeLedger',
    coreTime: 'SAP hat {hours} h wegen einer Kernzeitverletzung abgezogen',
    coreViolation: 'SAP führt an diesem Tag eine Kernzeitverletzung von {hours} h',
    frameCut: 'Außerhalb der Rahmenzeit streicht SAP {sap} h, TimeLedger {app} h'
  },
  kinds: {
    work: 'Arbeitstag',
    vacation: 'Urlaub',
    sick: 'Krank',
    flextime: 'Zeitausgleich',
    holiday: 'Feiertag',
    other: 'Sonstige Abwesenheit',
    shortTime: 'Kurzarbeit',
    training: 'Schulung (ganzer Tag)',
    none: 'nichts eingetragen'
  },
  balances: {
    title: 'Salden',
    label: 'Saldo',
    flexStart: 'Gleitzeitsaldo vor dem Zeitraum',
    flexEnd: 'Gleitzeitsaldo am Ende',
    vacation: 'Resturlaub am Ende',
    frameCut: 'Gestrichene Zeit (außerhalb der Rahmenzeit)',
    frameCutTip:
      'Vor Beginn oder nach Ende der Rahmenzeit gestempelte Arbeit, die nicht angerechnet wird, über die geprüften Tage. SAP: „Ist.o.pRZ“ minus die angerechnete Zeit ohne Arztbesuch. Tage mit übernommenem Wert zählen nicht mit.',
    vacationTip:
      'TimeLedger: Anspruch + Übertrag + Urlaubskorrekturen - Urlaubsstunden des Urlaubsjahres bis zum Ende des Zeitraums.',
    notInFile: 'nicht in der Datei',
    notTracked: 'vor deinem Gleitzeit-Start',
    agrees: 'stimmt',
    takeStart: 'Als Startwert übernehmen',
    takeStartTip:
      'Setzt das Gleitzeit-Startdatum auf den ersten Tag dieses Zeitraums und den Startsaldo auf den Saldo von SAP vor dem Zeitraum.',
    confirmTitle: 'SAP-Saldo als Startwert übernehmen?',
    confirmText:
      'Das Gleitzeit-Startdatum wird {date}, der Startsaldo {hours} h („GLZ-Saldo Vorperiode“ aus SAP). Tage vor dem {date} zählen dann nicht mehr für deinen Gleitzeitsaldo. Du kannst es rückgängig machen.',
    adjustCarryOver: 'Übertrag anpassen',
    adjustCarryOverTip:
      'Ändert den Übertrag des Urlaubsjahres {year} so, dass dein Resturlaub am Ende des Zeitraums dem „Resturlaub“ von SAP entspricht.',
    carryOverConfirmTitle: 'Urlaubsübertrag anpassen?',
    carryOverConfirmText:
      'Übertrag in das Urlaubsjahr {year}: aus {old} h wird {new} h. Dein Resturlaub am {date} entspricht dann den {sap} h von SAP. Dein Urlaubsjahr beginnt am {start} (Einstellungen > Urlaub) - beginnt es in SAP an einem anderen Tag, ändere das zuerst. Du kannst es rückgängig machen.',
    carryOverTooLarge:
      'Nicht anpassbar: Der Übertrag müsste {hours} h sein, mehr als 999 h. Prüf den Anspruch und den Beginn des Urlaubsjahres unter Einstellungen > Urlaub.'
  },
  transfers: {
    title: 'Gleitzeit-Umbuchungen',
    date: 'Datum',
    text: 'Umbuchung',
    hours: 'Stunden',
    status: 'In TimeLedger',
    inApp: 'Als Gleitzeit-Korrektur vorhanden',
    missing: 'Fehlt',
    byPayout: 'Durch die monatliche Auszahlung abgedeckt',
    double: 'Doppelt gezählt: monatliche Auszahlung und Gleitzeit-Korrektur',
    removeCorrection: 'Korrektur löschen',
    missingPayout: 'SAP hat für {month} keine Auszahlung gebucht',
    missingPayoutHint:
      'Deine Einstellung zieht an diesem Monatsende {hours} h ab. Bucht SAP die Auszahlung später nach, markier den Monat in der Stundenerfassung oder in den Einstellungen wieder als ausgezahlt.',
    cancelPayout: 'Auszahlung für diesen Monat aufheben',
    cancelled: 'Durch eine Gleitzeit-Korrektur aufgehoben'
  },
  coreTime: {
    title: 'Kernzeitverletzungen',
    date: 'Datum',
    hours: 'SAP',
    app: 'TimeLedger',
    hint: 'Zeigt einen Hinweis ({hours} h nicht abgedeckt)',
    noHint: 'Zeigt keinen Hinweis'
  },
  warnings: {
    title: 'Zeilen, die nicht gelesen werden konnten',
    show: '{count} Zeilen anzeigen',
    showOne: '1 Zeile anzeigen',
    hide: 'Zeilen ausblenden',
    line: 'Zeile {line}',
    codes: {
      unreadableLine: 'nicht lesbar',
      dayOutsidePeriod: 'Tag außerhalb des Auswertungszeitraums',
      duplicateDay: 'der Tag kommt zweimal vor',
      noDayValues: 'ein Tag ohne Werte',
      weekSumMismatch: 'die Wochensumme passt nicht zu den gelesenen Tagen - prüf diese Woche',
      endBeforeStart: 'ein Zeitraum endet vor seinem Beginn',
      noColumnHeader:
        'keine Spaltenüberschrift gefunden; die Werte wurden nach ihrer Reihenfolge gelesen'
    }
  }
}
