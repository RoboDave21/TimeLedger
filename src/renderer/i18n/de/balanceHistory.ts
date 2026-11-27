import type { Messages } from '../types'

/** German texts of Check > Flextime and vacation (glossary: docs/features/languages.md). */
export const balanceHistory: Messages['balanceHistory'] = {
  tabs: {
    label: 'Was prüfen',
    statement: 'SAP-Zeitnachweis',
    history: 'Gleitzeit und Urlaub'
  },
  kinds: {
    label: 'Stand',
    flextime: 'Gleitzeit',
    vacation: 'Urlaub'
  },
  empty: {
    title: 'Noch keine SAP-Stände',
    text: 'Importiere SAP-Zeitnachweise unter Import › SAP-Zeitnachweise, dann siehst du hier TimeLedger und SAP über die Jahre.',
    action: 'Zum Import'
  },
  gapMore: '{hours} mehr',
  gapLess: '{hours} weniger',
  agrees: 'stimmt',
  noStatement: 'kein Zeitnachweis',
  from: 'ab {month}',
  until: 'bis {month}',
  flex: {
    beforeStartTitle: 'Noch nichts zu vergleichen',
    beforeStart:
      'Die SAP-Stände liegen vor dem Gleitzeit-Startdatum ({date}). Davor führt TimeLedger keinen Gleitzeit-Saldo - ändere das Startdatum unter Einstellungen › Gleitzeit, um sie zu vergleichen.',
    source: '{range} · SAP-Stände aus {count} Zeitnachweisen',
    sourceOne: '{range} · SAP-Stände aus 1 Zeitnachweis',
    allAgree: 'Seit {month} endet jeder Monat in TimeLedger wie bei SAP.',
    oneCause:
      'Seit {month} endet jeder Monat in TimeLedger wie bei SAP - bis auf {cause}: SAP hat {gap}.',
    manyCauses:
      'Seit {month} endet fast jeder Monat in TimeLedger wie bei SAP - Unterschiede entstehen in {count} Monaten, zuerst {cause}: SAP hat {gap}.',
    checkMonth: '{month} prüfen',
    checkMonthTip: 'Öffnet den SAP-Zeitnachweis von {month} im ersten Reiter.',
    openMonth: '{month} öffnen',
    openMonthTip:
      'Öffnet {month} in der Stundenerfassung. Lade seinen Zeitnachweis im ersten Reiter, um ihn Tag für Tag zu vergleichen.',
    columns: {
      year: 'Jahr',
      start: 'Anfang',
      days: 'Tage',
      daysSub: 'Plus und Minus',
      payout: 'Auszahlung',
      reset: 'Zurücksetzen',
      resetSub: 'auf 40 h',
      other: 'Sonstige',
      otherSub: 'Korrekturen',
      end: 'Ende',
      app: 'TimeLedger',
      sap: 'SAP',
      difference: 'Unterschied'
    },
    monthsDiffer: '{count} Monate anders',
    monthDiffersOne: '1 Monat anders',
    monthsUnclear: '{count} Monate unklar',
    monthUnclearOne: '1 Monat unklar',
    unclear: 'unklar',
    nextStart: 'Folgemonat beginnt',
    unclearHint:
      'Das Monatsende bei SAP und der Beginn des Folgemonats weichen ab, und keine Auszahlung oder Korrektur in TimeLedger erklärt es. Beide Zeitnachweise ansehen; dieser Monat wird nicht verglichen.',
    payoutNone: 'keine',
    payoutNoneTip: 'Monat ohne Auszahlung (Einstellungen › Gleitzeit)',
    openMonthRow: '{month} in der Stundenerfassung öffnen',
    openCorrection: 'Unter Einstellungen › Gleitzeit öffnen',
    expand: 'Monate von {year} zeigen',
    collapse: 'Monate von {year} ausblenden',
    footnote:
      'Es gilt: Anfang + Tage − Auszahlung + Korrekturen = Ende. „Ende SAP“ ist der SAP-Stand nach der Auszahlung des Monats (dort beginnt der nächste Zeitnachweis). Ein Klick auf einen Monat öffnet ihn in der Stundenerfassung, ein Klick auf eine Korrektur unter Einstellungen › Gleitzeit.',
    chart: {
      app: 'Gleitzeit am Monatsende, TimeLedger',
      sap: 'SAP',
      differs: 'anders als SAP',
      reset: 'auf 40 h',
      missing: '{month} fehlt',
      difference: 'Unterschied',
      caption: 'Gleitzeit am Monatsende, TimeLedger und SAP',
      month: 'Monat'
    }
  },
  vacation: {
    none: 'Die gespeicherten SAP-Stände enthalten keinen Resturlaub.',
    source: 'Urlaubsjahr {range} · ',
    settingsLink: 'Einstellungen › Urlaub',
    allAgree: 'Jedes Urlaubsjahr endet in TimeLedger wie bei SAP.',
    oneDiff:
      'Jedes Urlaubsjahr endet in TimeLedger wie bei SAP - bis auf {year}: SAP hat Ende {month} {gap}.',
    manyDiffs:
      'In {count} Urlaubsjahren weichen TimeLedger und SAP voneinander ab, zuerst {year}: SAP hat Ende {month} {gap}.',
    gapMore: '{hours} mehr Resturlaub',
    gapLess: '{hours} weniger Resturlaub',
    running: 'läuft, bis {month}',
    columns: {
      year: 'Urlaubsjahr',
      carryOver: 'Übertrag',
      entitlement: 'Anspruch',
      corrections: 'Korrekturen',
      taken: 'Genommen',
      rest: 'Rest',
      app: 'TimeLedger',
      sap: 'SAP',
      difference: 'Unterschied'
    },
    openCorrection: 'Unter Einstellungen › Urlaub öffnen',
    footnote:
      'Es gilt: Übertrag + Anspruch + Korrekturen − Genommen = Rest. „Genommen“ zählt Urlaub bis zum Ende des Monats, mit dem SAP verglichen wird; geplanter Urlaub steht unter Einstellungen › Urlaub.'
  }
}
