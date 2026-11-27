import type { Messages } from '../types'

/** German texts of Import > SAP time statements (glossary: docs/features/languages.md). */
export const sapImport: Messages['sapImport'] = {
  title: 'Alte Jahre aus SAP-Zeitnachweisen füllen',
  intro:
    'GFOS reicht nur 12 Monate zurück. Für ältere Monate wähle die Zeitnachweise, die SAP jeden Monat schickt - gern alle auf einmal. TimeLedger füllt damit leere Tage: Stempelzeiten, Abwesenheiten, Feiertage, Gleitzeit und Urlaub. Tage, die schon in TimeLedger stehen, bleiben, wie sie sind - sie werden nur verglichen.',
  chooseFiles: 'Dateien auswählen…',
  chooseFolder: 'Ganzen Ordner auswählen…',
  reading: 'Wird gelesen…',
  dropHint:
    'Oder die Dateien hierher ziehen - .txt, beliebig viele. Vor dem Übernehmen siehst du eine Vorschau.',
  exampleHint: 'Browser-Vorschau: Beide Knöpfe laden erfundene Zeitnachweise alter Jahre.',
  checkHint: 'Den Zeitnachweis des letzten Monats vergleichst du unter Prüfen.',
  openCheck: 'Prüfen öffnen',
  readFailed: 'Die Dateien konnten nicht gelesen werden: {error}',
  noStatements: 'Keine der gewählten Dateien ist ein SAP-Zeitnachweis.',

  head: '{count} Zeitnachweise · {range}',
  headOne: '1 Zeitnachweis · {range}',
  chooseOther: 'Andere Dateien auswählen',
  lead: {
    fill: '{count} Tage werden gefüllt.',
    fillOne: '1 Tag wird gefüllt.',
    existing: '{count} Tage stehen schon in TimeLedger und bleiben, wie sie sind.',
    existingOne: '1 Tag steht schon in TimeLedger und bleibt, wie er ist.',
    agree: 'Bei {percent} der Tage rechnet SAP genau wie deine Regeln.',
    nothing: 'Nichts zu übernehmen: Alle Tage dieser Zeitnachweise stehen schon in TimeLedger.',
    onlyOther:
      'Keine leeren Tage zu füllen. TimeLedger übernimmt nur SAPs Monatsstände und die Einstellungen unten.'
  },

  tableLabel: 'Zeitnachweise pro Jahr',
  columns: {
    year: 'Jahr',
    months: 'Monate',
    times: 'Tage mit Zeiten',
    absent: 'Ganze Tage abwesend',
    existing: 'Schon in TimeLedger',
    skipped: 'Übersprungen',
    rules: 'Wie deine Regeln rechnen'
  },
  fromMonth: 'ab {month}',
  toMonth: 'bis {month}',
  expand: 'Monate von {year} zeigen',
  collapse: 'Monate von {year} ausblenden',
  total: 'Summe',
  strip: {
    filled: 'wird gefüllt',
    existing: 'schon in TimeLedger - bleibt, wird nur verglichen',
    mixed: 'teils schon in TimeLedger',
    provisional: 'mit vorläufigen Tagen (übersprungen)',
    missing: 'kein Zeitnachweis',
    tip: '{month}: {state}',
    legend: 'Was die Monatskästchen bedeuten'
  },
  rules: {
    allSame: 'alle gleich',
    differ: '{count} Tage anders',
    differOne: '1 Tag anders',
    show: 'zeigen',
    hide: 'ausblenden',
    compared: 'verglichen: {count} Tage anders',
    comparedOne: 'verglichen: 1 Tag anders',
    comparedSame: 'verglichen: alle gleich',
    inCheck: 'in Prüfen ansehen',
    totalAgree: '{percent} gleich',
    notTaken: 'nicht übernommen (wäre negativ)',
    listLabel: 'Tage, an denen SAP {year} anders gerechnet hat'
  },
  skipped: {
    provisional: '{count} vorläufige Tage',
    provisionalOne: '1 vorläufiger Tag',
    other: '{count} Tage übersprungen',
    otherOne: '1 Tag übersprungen',
    missing: '{month} fehlt',
    missingMany: '{count} Monate fehlen',
    days: '{count} Tage',
    daysOne: '1 Tag',
    months: '{count} Monate',
    monthsOne: '1 Monat'
  },
  month: {
    missing: 'Kein Zeitnachweis - die Tage bleiben leer.',
    missingNext:
      'Kein Zeitnachweis - die Tage bleiben leer. Was SAP im {month} gerechnet hat, kommt als eine Korrektur „{note}“ in den {next}.',
    existing: 'schon in TimeLedger',
    payout: 'Auszahlung {hours} h',
    noPayout: 'Keine Auszahlung',
    correction: '{note} {hours} h',
    entitlement: 'Urlaubsanspruch {hours} h',
    entitlementExtra: 'Urlaubsanspruch {hours} h + {extra} h laut SAP',
    duplicate: 'in zwei Dateien - der spätere Ausdruck zählt'
  },

  other: {
    title: 'Was sonst passiert',
    kinds: 'Arten der Tage',
    kindsTimes: 'Stempelzeiten mit ihren Arten wie bei SAP (Büro, Homeoffice, Arztbesuch)',
    labelDays: '{kind} {count} Tage',
    labelDaysOne: '{kind} 1 Tag',
    wholeDays: 'Ganze Tage: {list}',
    wholeDay: '{kind} {count}',
    holidays: 'Feiertage so, wie SAP sie hat.',
    holidaysRemoved:
      'Kein freier Tag laut SAP: {dates} – SAP zeigt dort einen Arbeitstag, deshalb fällt der Tag in diesem Jahr aus der Feiertagsliste. Gesetzliche Feiertage bleiben immer.',
    holidaysChanged: 'Feiertage so, wie SAP sie hat: {added} dazu, {removed} weg.',
    flextime: 'Gleitzeit',
    flexStart: 'Startet am {date} mit SAPs Stand {hours} h (bisher {oldDate}, {oldHours} h).',
    flexNone:
      'Bleibt, wie sie ist: Die Zeitnachweise liegen in TimeLedgers eigenem Gleitzeit-Zeitraum und werden nur verglichen.',
    payouts: 'Monatliche Auszahlung in den Einstellungen: {amounts}',
    payoutSkips: '{count} Monate ohne Auszahlung',
    payoutSkipsOne: '1 Monat ohne Auszahlung',
    corrections:
      'Wo SAP einen Monat anders beginnt, als der vorige endete, entsteht eine Korrektur mit Grund: {list}',
    correctionCount: '{count} × {reason}',
    monthMissing: 'Monat fehlt',
    transferReason: 'Umbuchung laut SAP',
    junction:
      'Am {date} gleicht eine Korrektur „{note}“ von {hours} h an deinen bisherigen Startwert an - ab dort bleibt jeder Stand genau, wie er ist.',
    vacation: 'Urlaub',
    yearStartChange:
      'Das Urlaubsjahr beginnt künftig am {new} statt am {old} - wie bei SAP. Alle Urlaubsjahre und der Urlaubsstand richten sich ab jetzt nach diesem Datum.',
    entitlement: 'Anspruch jedes Jahr {hours} h, Übertrag laut SAP für {count} Urlaubsjahre.',
    entitlementOne: 'Anspruch jedes Jahr {hours} h, Übertrag laut SAP für 1 Urlaubsjahr.',
    entitlementNone: 'Anspruch jedes Jahr {hours} h; kein Übertrag ändert sich.',
    extra:
      'SAP hat in {count} Urlaubsjahren {hours} h mehr gutgeschrieben - das kommt jeweils als Urlaubs-Korrektur „{note}“ am ersten Tag des Urlaubsjahres.',
    extraOne:
      'SAP hat in einem Urlaubsjahr {hours} h mehr gutgeschrieben - das kommt als Urlaubs-Korrektur „{note}“ am ersten Tag des Urlaubsjahres.',
    otherEntitlement:
      'In {years} hat SAP weniger als den Anspruch gutgeschrieben (Rest verfallen) - bleibt unverändert.',
    protectedYears:
      '{count} Urlaubsjahre mit Daten in TimeLedger bleiben, wie sie sind; ihre Monatsenden weichen von SAP ab.',
    protectedYearsOne:
      '1 Urlaubsjahr mit Daten in TimeLedger bleibt, wie es ist; seine Monatsenden weichen von SAP ab.',
    lateReprint:
      'Die Nachdrucke vom {date} zeigen für {years} keinen Resturlaub – SAP druckt alte Urlaubsstände nicht nach. Die Werte kommen aus den damaligen Ausdrucken, wo vorhanden.',
    skipped: 'Übersprungen',
    provisional: '{count} vorläufige Tage (in SAP noch geplant, nicht endgültig)',
    provisionalOne: '1 vorläufiger Tag (in SAP noch geplant, nicht endgültig)',
    warning: '{count} Tage mit einer Lesewarnung',
    warningOne: '1 Tag mit einer Lesewarnung',
    unknownLabel: '{count} Tage mit unbekannter Abwesenheit ({labels})',
    unknownLabelOne: '1 Tag mit unbekannter Abwesenheit ({labels})',
    noLabel: '{count} Tage mit SAP-Werten, aber ohne Text',
    noLabelOne: '1 Tag mit SAP-Werten, aber ohne Text',
    missing: 'Es fehlt: {months}',
    duplicates: '{count} Monate stehen in zwei Dateien - der spätere Ausdruck zählt.',
    duplicatesOne: '1 Monat steht in zwei Dateien - der spätere Ausdruck zählt.',
    unreadable: '{count} Dateien sind keine Zeitnachweise und bleiben weg: {names}',
    unreadableOne: '1 Datei ist kein Zeitnachweis und bleibt weg: {names}',
    nothingSkipped: 'Nichts.'
  },

  footer:
    'Ein Schritt - mit Strg+Z rückgängig. Tage, die schon in TimeLedger stehen, werden nie überschrieben.',
  apply: '{count} Tage übernehmen',
  applyOne: '1 Tag übernehmen',
  applyOther: 'Übernehmen',
  applied: '{count} Tage aus SAP-Zeitnachweisen übernommen',
  appliedOne: '1 Tag aus SAP-Zeitnachweisen übernommen',
  appliedOther: 'SAP-Zeitnachweise übernommen',
  yearStart: {
    suggest:
      'Bei SAP beginnt das Urlaubsjahr am {sap} – dort steigt der Resturlaub. Deine Einstellung bleibt, wie sie ist, außer du wählst diesen Beginn.',
    use: 'Beginn am {sap}',
    chosen: 'Das Urlaubsjahr beginnt künftig am {sap} statt am {own}, wie bei SAP.',
    keep: '{own} behalten'
  },
  done: {
    title: '{count} Tage übernommen',
    titleOne: '1 Tag übernommen',
    titleOther: 'SAP-Zeitnachweise übernommen',
    text: 'Die alten Jahre stehen jetzt in TimeLedger. Strg+Z macht alles in einem Schritt rückgängig.',
    openTimesheet: '{month} in der Stundenerfassung öffnen',
    openCheck: 'Gleitzeit und Urlaub prüfen',
    again: 'Weitere Dateien auswählen'
  },

  notes: {
    resetTo40: 'Zurücksetzen auf 40 h',
    missingMonth: '{months} fehlt',
    missingMonths: '{months} fehlen',
    recalculation: 'Nachberechnung laut SAP',
    junction: 'Angleich an bisherigen Startwert',
    vacationExtra: 'laut SAP',
    holiday: 'Feiertag laut SAP',
    holidayLabel: 'Feiertag laut SAP ({label})',
    sapLabel: 'SAP: {label}'
  },

  checkMany:
    'Mehrere Monate oder alte Jahre? Unter Import › SAP-Zeitnachweise übernimmst du ganze Jahre auf einmal.',
  toImport: 'Zum Import'
}
