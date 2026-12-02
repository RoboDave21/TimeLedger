import type { Messages } from '../types'

export const monthCard: Messages['monthCard'] = {
  title: 'Ganzer Monat',
  projectsOne: '1 Projekt',
  projects: '{count} Projekte',
  lineLabel: 'Ganzer Monat {month}',
  lineLabelShare: 'Ganzer Monat {month}, {share} auf Projekten',
  lead: 'Tippe die Monatssumme – sie wird auf „Ganze Woche“ der Wochen verteilt.',
  gridLabel: 'Ganzer Monat {month} nach Projekten',
  monthCol: 'Ganzer Monat',
  monthColLabel: 'Ganzer Monat: {tip}',
  monthColTip:
    'Die Stunden des Projekts im ganzen Monat. Eine neue Summe verteilt den Unterschied auf „Ganze Woche“ der Wochen, nach dem offenen Rest jeder Woche.',
  weekColTip: '{week}, {range}: Stunden an Tagen und Ganze Woche',
  weekBookedTip: '{state} – eine neue Monatssumme lässt diese Woche aus.',
  weekHead: '{details}. Öffnet die Woche.',
  monthInput: '{name}, ganzer Monat, Stunden',
  weekCell: '{name}, {week}: {hours}',
  restOfMonth: 'Rest des Monats',
  restOpenMonth: 'Noch frei in den Wochen für eine neue Monatssumme',
  weekList: 'KW {list}',
  weekRange: 'KW {first} – {last}',
  and: '{a} und {b}',
  bookedOne: '{weeks} ist schon in SAP gebucht – verteilt auf {open}.',
  bookedMany: '{weeks} sind schon in SAP gebucht – verteilt auf {open}.',
  bookedAll: '{month} ist schon in SAP gebucht – eine neue Monatssumme fragt zuerst.',
  preview: {
    raise: '{hours} nach dem offenen Rest der Wochen → {parts} · danach bleiben {rest} Rest.',
    raiseBeyond:
      '{hours} → {parts}. {over} mehr als der Rest des Monats – die Wochen zeigen dann „zu viel“.',
    lower: '{hours} weniger, nur aus „Ganze Woche“ → {parts}. Stunden an Tagen bleiben.',
    tooLow:
      'Nur {week} stehen in „Ganze Woche“ – die übrigen {days} stehen an Tagen. Ändere sie dort.',
    needsBookedRaise:
      'Alle Wochen mit Arbeitszeit sind schon in SAP gebucht – Enter fragt, bevor verteilt wird.',
    needsBookedLower:
      'Ein Teil steht in „Ganze Woche“ schon gebuchter Wochen – Enter fragt, bevor sie geändert werden.',
    keys: 'Enter verteilt, Escape bricht ab.'
  },
  confirm: {
    raiseTitle: '{month} ist schon in SAP gebucht',
    raiseMessage:
      'Alle Wochen mit Arbeitszeit sind gebucht. Verteilst du trotzdem, zeigen sie „Nach dem Buchen geändert“ und du buchst in SAP um.',
    raiseConfirm: 'Trotzdem verteilen',
    lowerTitle: 'Gebuchte Wochen ändern?',
    lowerMessage:
      'In „Ganze Woche“ der noch nicht gebuchten Wochen steht nicht genug. Der Rest wird aus gebuchten Wochen genommen; sie zeigen danach „Nach dem Buchen geändert“ und du buchst in SAP um.',
    lowerConfirm: 'Trotzdem ändern'
  },
  doneRaise: '{hours} {name} auf {count} Wochen verteilt (Ganze Woche)',
  doneRaiseOne: '{hours} {name} in {week} eingetragen (Ganze Woche)',
  doneLower: '{hours} {name} aus {count} Wochen zurückgenommen (Ganze Woche)',
  doneLowerOne: '{hours} {name} aus {week} zurückgenommen (Ganze Woche)',
  undo: 'Rückgängig'
}
