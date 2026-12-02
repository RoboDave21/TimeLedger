import type { Messages } from '../types'

export const rowMenu: Messages['rowMenu'] = {
  remove: 'Zeile entfernen',
  removeTitleWeek: 'Zeile {name} aus {week} entfernen?',
  removeTitleMonth: 'Zeile {name} aus dem {month} entfernen?',
  removeMessage:
    'Achtung: In dieser Zeile sind {hours} verbucht. Beim Entfernen werden diese Stunden gelöscht.',
  removeBookedWeek:
    'Davon sind {booked} schon in SAP gebucht. Danach zeigt die Woche „Nach dem Buchen geändert“ - dann buchst du in SAP um.',
  removeBookedMonth:
    'Davon sind {booked} schon in SAP gebucht. Danach zeigen diese Wochen „Nach dem Buchen geändert“ - dann buchst du in SAP um.',
  removeStays:
    'Die Tage im {month} ({range}) behalten ihre Stunden - sie zählen dort, deshalb bleibt die Zeile für sie stehen.',
  removeConfirm: 'Entfernen',
  clearTitleWeek: 'Zeile {name} in {week} leeren?',
  clearTitleMonth: 'Zeile {name} im {month} leeren?',
  clearMessage:
    'Achtung: In dieser Zeile sind {hours} verbucht. Beim Leeren werden diese Stunden gelöscht.',
  clearStays: 'Die Tage im {month} ({range}) behalten ihre Stunden - sie zählen dort.',
  clearConfirm: 'Leeren',
  removed: 'Zeile {name} entfernt',
  removedHours: 'Zeile {name} entfernt · {hours} gelöscht',
  undo: 'Rückgängig',
  monthMoves: 'Verschiebt {hours} in {weeks}.',
  inMonth: 'schon in diesem Monat',
  monthBookedMessage:
    '{booked} von {from} in {weeks} sind schon in SAP gebucht. Nach dem Tausch zeigen diese Wochen „Nach dem Buchen geändert“ - dann buchst du in SAP um: {from} −{booked}, {to} +{booked}.',
  nothingLeftMonth: 'In diesem Monat ist nichts mehr zuzuweisen'
}
