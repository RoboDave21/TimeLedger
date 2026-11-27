/** German texts of the SAP-Buchung. */
import type { Messages } from '../types'

export const booking: Messages['booking'] = {
  period: {
    label: 'Zeitraum',
    kinds: { month: 'Monat', week: 'Woche', day: 'Tag', custom: 'Freier Zeitraum' },
    previous: 'Vorheriger Zeitraum',
    next: 'Nächster Zeitraum',
    from: 'Von',
    to: 'Bis'
  },
  status: {
    none: 'Nicht gebucht',
    partial: 'Teilweise gebucht',
    booked: 'Gebucht',
    changed: 'Nach dem Buchen geändert'
  },
  figures: {
    label: 'Zahlen dieses Zeitraums',
    worked: 'Ist',
    onProjects: 'Auf Projekten',
    rest: 'Rest, bleibt auf Kostenstelle',
    alreadyBooked: 'Bereits gebucht',
    toBookNow: 'Jetzt zu buchen',
    inTable: 'In der Tabelle',
    inTableSub: 'gebuchte Stunden eingeschlossen'
  },
  onlyUnbooked: 'Nur noch nicht gebuchte Stunden',
  onlyUnbookedNoEffect:
    'In diesem Zeitraum ist noch nichts gebucht, daher macht das keinen Unterschied.',
  table: {
    label: 'Buchungstabelle für {period}',
    changeFormat: 'Format ändern',
    formatHint: 'Die Spalten und ihre Reihenfolge sind genau das, was „Für SAP kopieren“ kopiert.',
    copyColumn: 'Spalte „{column}“ kopieren',
    columnCopied: '{count} Werte von „{column}“ kopiert',
    columnCopiedOne: '1 Wert von „{column}“ kopiert',
    total: 'Summe',
    missing: 'fehlt',
    showDays: 'Tage hinter {name} anzeigen',
    hideDays: 'Tage hinter {name} ausblenden',
    wholeWeek: 'Ganze Woche {week}',
    wholeWeekTip: 'Stunden für die ganze Woche, gezählt am ersten Tag ({date})',
    openDay: '{date} in der Stundenerfassung öffnen'
  },
  text: {
    label: 'Text für diese Buchung',
    reset: 'Vorlage verwenden',
    hintTemplate:
      'Aus der Vorlage in den Einstellungen. Bei Kostenstellen-Positionen wird „ - <Projektname>“ angehängt.',
    hintOverride:
      'Wird nur für diesen Export unverändert für jede Zeile verwendet; der Projektname wird nicht angehängt. Nicht gespeichert.'
  },
  postingDate: {
    label: 'Buchungsdatum',
    tip: 'Letzter Tag des Zeitraums',
    copy: 'Buchungsdatum kopieren',
    copied: 'Buchungsdatum {date} kopiert'
  },
  actions: {
    copyForSap: 'Für SAP kopieren',
    copied: '{count} Zeilen für SAP kopiert',
    copiedOne: '1 Zeile für SAP kopiert',
    copyFailed: 'Kopieren in die Zwischenablage nicht möglich. Bitte noch einmal versuchen.',
    markBooked: 'Als gebucht markieren',
    nothingToMark: 'In diesem Zeitraum ist nichts mehr zu buchen',
    markTitle: '{period} als gebucht markieren?',
    markMessage: '{lines} mit {hours} h werden als in SAP erfasst gespeichert.',
    markOnlyUnbooked: 'Gespeichert werden nur die noch nicht gebuchten Stunden.',
    markNoReceiverOne:
      '1 Zeile hat keinen Empfänger ({names}), SAP kann sie also nicht buchen. Sie wird trotzdem als gebucht markiert.',
    markNoReceiver:
      '{count} Zeilen haben keinen Empfänger ({names}), SAP kann sie also nicht buchen. Sie werden trotzdem als gebucht markiert.',
    markOverWarning:
      'In {weeks} sind mehr Stunden zugewiesen als gearbeitet. Solche Stunden dürfen nicht gebucht werden - bitte zuerst prüfen.',
    marked: '{period} als gebucht markiert',
    undo: 'Rückgängig'
  },
  count: {
    lines: '{count} Zeilen',
    linesOne: '1 Zeile'
  },
  empty: {
    noHoursTitle: 'Keine Stunden auf Projekten in diesem Zeitraum',
    noHoursText: 'Stunden in der Stundenerfassung Projekten zuweisen und dann hier buchen.',
    allBookedTitle: 'In diesem Zeitraum ist alles gebucht',
    allBookedText:
      'Alle Stunden auf Projekten sind als gebucht markiert. „Nur noch nicht gebuchte Stunden“ ausschalten, um die ganze Tabelle wieder zu sehen.',
    unknownOnlyTitle: 'Hier lässt sich nichts buchen',
    unknownOnlyText:
      'Die übrigen Stunden dieses Zeitraums liegen auf Projekten, die nicht mehr in deiner Projektliste sind (siehe oben). Verschiebe sie in der Stundenerfassung auf ein Projekt.',
    openTimesheet: 'Stundenerfassung öffnen'
  },
  attention: {
    label: 'Was Aufmerksamkeit braucht',
    missingReceiverTitle: 'Projekt ohne Empfänger',
    missingReceiverText:
      '„{name}“ hat keinen Empfänger (PSP-Element oder Kostenstelle), daher kann SAP die {hours} h nicht buchen.',
    editProject: 'Projekt bearbeiten',
    unknownTitle: 'Stunden auf einem Projekt, das es nicht mehr gibt',
    unknownText:
      'Diese Stunden liegen auf einem Projekt oder einer Unterposition, die nicht mehr in deiner Projektliste ist. Sie fehlen in der Tabelle, weil SAP keinen Empfänger dafür hat: Verschiebe sie in der Stundenerfassung auf ein Projekt.',
    unknownProject: '{hours} h auf einem gelöschten Projekt',
    unknownSub: '{hours} h auf einer gelöschten Unterposition von „{name}“',
    overTitle: 'Mehr Stunden zugewiesen als gearbeitet',
    overText:
      'Auf Projekten liegen mehr Stunden als gearbeitet wurden. Solche Stunden dürfen nicht gebucht werden: bitte in der Stundenerfassung korrigieren.',
    overBadge: '{hours} zu viel',
    showInTimesheet: 'In der Stundenerfassung zeigen',
    diffTitle: 'Nach dem Buchen geändert',
    diffText:
      'Diese Stunden wurden in SAP gebucht und danach hier verringert oder entfernt. SAP hat noch die gebuchten Werte: sie müssen in SAP von Hand korrigiert werden.',
    diffProject: 'Projekt',
    diffDate: 'Datum',
    diffBooked: 'Gebucht',
    diffNow: 'Jetzt',
    diffDifference: 'Differenz',
    acceptCurrent: 'Aktuelle Werte übernehmen',
    acceptHint:
      'Nach der Korrektur in SAP: speichert eine Korrekturbuchung, damit TimeLedger und SAP wieder übereinstimmen.',
    accepted: 'Aktuelle Werte für {period} übernommen'
  },
  notes: {
    stillOpen:
      'Dieser Zeitraum reicht bis heute oder in die Zukunft - Stunden können sich noch ändern.',
    cutCountedHere:
      '{week} hat {hours} h für die ganze Woche. Sie zählen am {date} und sind in dieser Tabelle.',
    cutElsewhere:
      '{week} hat {hours} h für die ganze Woche. Sie zählen am {date} und werden daher mit dem Zeitraum gebucht, der diesen Tag enthält, nicht hier.'
  },
  documentNo: {
    label: 'Belegnummer',
    hint: 'Aus SAP, um diese Buchung dort später wiederzufinden.',
    short: 'Beleg {number}',
    add: 'Belegnummer ergänzen',
    copy: 'Belegnummer kopieren',
    edit: 'Belegnummer bearbeiten',
    copied: 'Belegnummer {number} kopiert'
  },
  history: {
    title: 'Verlauf',
    empty: 'Noch keine Buchung markiert.',
    markedAt: 'Markiert {date}, {time}',
    correction: 'Korrektur',
    showLines: 'Zeilen von {period} anzeigen',
    hideLines: 'Zeilen von {period} ausblenden',
    copyAgain: 'Erneut kopieren',
    takeBack: 'Buchung zurücknehmen',
    takeBackTitle: 'Buchung {period} zurücknehmen?',
    takeBackText:
      'Die Stunden dieser Buchung gelten wieder als nicht gebucht. SAP selbst wird nicht geändert.',
    takeBackCorrectionsOne:
      'Die später dafür gespeicherte Korrekturbuchung wird mit zurückgenommen.',
    takeBackCorrections:
      'Die {count} später dafür gespeicherten Korrekturbuchungen werden mit zurückgenommen.',
    takenBack: 'Buchung {period} zurückgenommen',
    stillBookedOne: '1 weitere Buchung für {period} bleibt bestehen ({hours} h gebucht).',
    stillBooked: '{count} weitere Buchungen für {period} bleiben bestehen ({hours} h gebucht).',
    takeBackAll: 'Alle {count} Buchungen für {period} zurücknehmen',
    takenBackAll: '{count} Buchungen für {period} zurückgenommen',
    more: 'Buchungsaktionen'
  }
}
