/** German texts of sub-positions ("Unterpositionen"): Einstellungen, Projektdialog, Projektliste, Auswertung. */
import type { Messages } from '../types'

export const subPositions: Messages['subPositions'] = {
  settings: {
    intro:
      'Manche Projekte buchst du in SAP nicht auf das Projekt selbst, sondern auf Unterpositionen: Projektnummer plus Endung. Hier legst du fest, welche Projekte das sind und welche Unterpositionen sie bekommen. In Projekte kannst du einem einzelnen Projekt weitere geben.',
    kindName: '{prefix}-Projekte',
    kindNameEmpty: 'Neue Projektart',
    prefixes: 'Empfänger beginnt mit',
    prefixesHint:
      'Projekte, deren Empfänger so beginnt, bekommen die Unterpositionen unten. Alte Schreibweisen mit M davor (MAF) zählen nur, wenn sie auch hier stehen.',
    addPrefix: '+ Anfang',
    addPrefixTo: 'Anfang zu {kind} hinzufügen',
    removePrefix: '{prefix} entfernen',
    defaultsTitle: 'Unterpositionen',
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
      'Die Endung steht in SAP hinter der Projektnummer und beginnt mit einem Punkt. Sie ist bei allen Projekten einer Art gleich.',
    missingOne: '1 deiner {kind} hat noch keine Unterpositionen.',
    missingMany: '{count} deiner {kind} haben noch keine Unterpositionen.',
    give: 'Ihnen diese Unterpositionen geben',
    givenOne: '1 Projekt hat die Unterpositionen bekommen.',
    givenMany: '{count} Projekte haben die Unterpositionen bekommen.',
    removeKind: '{kind} entfernen',
    kindRemoved: '{kind} entfernt.',
    addKind: 'Projektart hinzufügen',
    newKindPlaceholder: 'z. B. EN',
    newKindLabel: 'Empfänger der neuen Projektart beginnt mit',
    noKinds: 'Noch keine Projektart: Kein Projekt bekommt automatisch Unterpositionen.'
  },
  dialog: {
    title: 'Unterpositionen',
    codeHint: 'PSP-Element des Projekts, ohne Unterposition.',
    onlyHere: 'nur hier',
    onlyHereTip: 'Nicht unter den Unterpositionen der {kind} in den Einstellungen',
    onlyHereTipAny: 'Nicht unter den Unterpositionen in den Einstellungen',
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
