/** German texts of sub-positions ("Unterpositionen"): Einstellungen, Projektdialog, Projektliste, Auswertung. */
import type { Messages } from '../types'

export const subPositions: Messages['subPositions'] = {
  settings: {
    intro:
      'In SAP buchst du {prefix}-Projekte nicht auf das Projekt selbst, sondern auf Unterpositionen. Diese Unterpositionen bekommt jedes neue {prefix}-Projekt. In Projekte kannst du einem Projekt weitere hinzufügen.',
    prefix: 'Gilt für Projekte, deren Empfänger beginnt mit',
    defaultsTitle: 'Deine Unterpositionen',
    name: 'Name',
    namePlaceholder: 'z. B. Anlagendesign',
    ending: 'Endung',
    endingPlaceholder: '.3.00.07',
    endingOf: 'Endung von {name}',
    example: 'So sieht der Empfänger aus',
    endingRefused: 'Eine Endung ist nötig, und jede Endung nur einmal.',
    add: 'Unterposition hinzufügen',
    moveUp: 'Nach oben',
    moveDown: 'Nach unten',
    remove: '{name} entfernen',
    endingHint:
      'Die Endung steht in SAP hinter der Projektnummer und beginnt mit einem Punkt. Sie ist bei all deinen {prefix}-Projekten gleich.',
    missingOne: '1 deiner {prefix}-Projekte hat noch keine Unterpositionen.',
    missingMany: '{count} deiner {prefix}-Projekte haben noch keine Unterpositionen.',
    give: 'Ihnen diese Unterpositionen geben',
    givenOne: '1 Projekt hat die Unterpositionen bekommen.',
    givenMany: '{count} Projekte haben die Unterpositionen bekommen.'
  },
  dialog: {
    title: 'Unterpositionen',
    codeHint: 'PSP-Element des Projekts, ohne Unterposition.',
    onlyHere: 'nur hier',
    onlyHereTip: 'Nicht unter deinen Unterpositionen in den Einstellungen',
    hint: 'Gebucht wird auf Empfänger + Endung, z. B. {example}. Eine Unterposition mit Stunden kann nicht entfernt werden.',
    inUse: 'Hat Stunden oder Buchungen - kann nicht entfernt werden',
    add: 'Unterposition hinzufügen',
    remove: '{name} entfernen'
  },
  list: {
    withoutSub: 'Ohne Unterposition',
    withoutSubTip: 'Stunden direkt auf dem Projekt (aus der Zeit vor den Unterpositionen)'
  },
  insights: {
    title: 'Nach Unterposition',
    projectItself: 'Projekt selbst'
  }
}
