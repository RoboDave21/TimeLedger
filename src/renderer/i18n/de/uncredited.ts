/** German texts of "Gestrichene Zeit" (Arbeit außerhalb der Rahmenzeit, nicht angerechnet). */
import type { Messages } from '../types'

export const uncredited: Messages['uncredited'] = {
  term: 'Gestrichene Zeit',
  linkTip:
    'Außerhalb der Rahmenzeit {frame} gearbeitet, nicht angerechnet. Klicken zeigt die Tage.',
  explain:
    'Außerhalb der Rahmenzeit {frame} gearbeitet und vom Zeiterfassungssystem nicht angerechnet, eine Zeile pro Tag. Der automatische Pausenabzug gehört nicht dazu.',
  settledHint:
    'Tage mit übernommenem Wert (aus dem SAP-Zeitnachweis oder der alten Excel-Datei) gelten als erledigt und stehen nicht in der Liste.',
  creditHint:
    'Minuten, die du hier (oder im Tag) anrechnest, zählen nicht mehr als gestrichen; der kopierte Text lässt sie weg.',
  frameStartOnly: 'ab {time}',
  frameEndOnly: 'bis {time}',
  columns: {
    day: 'Tag',
    clocked: 'Gestempelt',
    cut: 'Gestrichen',
    duration: 'Dauer'
  },
  totalBoth: '{minutes} ({hours} h)',
  total: 'Summe',
  openDay: '{day} in der Stundenerfassung öffnen',
  copy: 'Als Text kopieren',
  copied: 'Liste kopiert - du kannst sie in eine E-Mail einfügen',
  copyFailed: 'Die Liste konnte nicht kopiert werden',
  text: {
    title:
      'Gestrichene Zeit {period} (außerhalb der Rahmenzeit {frame} gearbeitet, nicht angerechnet)',
    line: '{day}: gestempelt {clocked}; gestrichen {pieces} = {minutes}',
    total: 'Summe: {total}'
  }
}
