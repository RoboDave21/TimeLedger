/** German texts of sub-positions ("Unterpositionen"): Einstellungen, Projektdialog, Projektliste, Auswertung. */
import type { Messages } from '../types'

export const subPositions: Messages['subPositions'] = {
  settings: {
    intro:
      'Manche Projekte buchst du in SAP nicht auf die Projektnummer, sondern auf Unterpositionen: Projektnummer plus Endung, z. B. AF123456.3.00.07. Hier trägst du diese Unterpositionen einmal je Nummernanfang ein - mit deinen Kategorien hat das nichts zu tun.',
    kindName: '{prefix}-Projekte',
    kindNameEmpty: 'Neue Liste',
    listTitle: 'Unterpositionen für {prefixes}',
    listTitleEmpty: 'Neue Liste',
    prefixes: 'Empfänger beginnt mit',
    prefixesHint:
      'Für Projekte, deren Empfänger so beginnt, gelten die Unterpositionen unten - bevor ein Projekt sie bekommt, fragt dich die App. Alte Schreibweisen mit M davor (MAF) zählen nur, wenn sie auch hier stehen.',
    addPrefix: '+ Anfang',
    addPrefixTo: 'Anfang zu {list} hinzufügen',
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
      'Die Endung steht in SAP hinter der Projektnummer und beginnt mit einem Punkt. Umbenennen oder Entfernen hier ändert deine Projekte nicht - sie behalten ihre Unterpositionen.',
    askAll: 'Auch bei deinen {count} bestehenden {prefix}-Projekten anlegen?',
    askAllArchived:
      'Auch bei deinen {count} bestehenden {prefix}-Projekten anlegen (davon {archived} archiviert)?',
    askAllOne: 'Auch bei deinem bestehenden {prefix}-Projekt anlegen?',
    addAll: 'Bei allen anlegen',
    onlyNew: 'Nur für neue Projekte',
    addedOne: '„{name}“ bei 1 Projekt angelegt.',
    addedMany: '„{name}“ bei {count} Projekten angelegt.',
    repairOne: '1 Projekt hat die Unterposition {ending} noch ohne Namen',
    repairMany: '{count} Projekte haben die Unterposition {ending} noch ohne Namen',
    repairApply: '„{name}“ übernehmen',
    repairedOne: '1 Projekt: Unterposition {ending} heißt jetzt „{name}“.',
    repairedMany: '{count} Projekte: Unterposition {ending} heißt jetzt „{name}“.',
    missingOne: '1 {prefix}-Projekt hat noch keine Unterpositionen.',
    missingMany: '{count} {prefix}-Projekte haben noch keine Unterpositionen.',
    give: 'Alle anlegen',
    givenOne: '1 Projekt hat die Unterpositionen bekommen.',
    givenMany: '{count} Projekte haben die Unterpositionen bekommen.',
    removeKind: 'Diese Liste entfernen',
    kindRemoved: 'Liste entfernt. Deine Projekte behalten ihre Unterpositionen.',
    addKind: 'Weitere Liste hinzufügen (z. B. für EN-Projekte)',
    newKindPlaceholder: 'z. B. EN',
    newKindLabel: 'Die neue Liste gilt für Empfänger, die beginnen mit',
    noKinds: 'Noch keine Liste: Kein Projekt bekommt automatisch Unterpositionen.'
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
  bare: {
    title: 'Stunden auf dem Projekt selbst',
    text: 'Auf diesem Projekt liegen schon {hours} h direkt auf dem Projekt, aus der Zeit vor den Unterpositionen. Wohin sollen sie?',
    booked:
      'Davon sind {hours} h als in SAP gebucht markiert: Nach dem Verschieben zeigt SAP-Buchung sie als „Nach dem Buchen geändert“.',
    moveTo: 'Stunden verschieben auf',
    placeholder: 'Bitte wählen ...',
    keep: 'Auf „Ohne Unterposition“ lassen',
    missing: 'Wähle, wohin die Stunden auf dem Projekt selbst sollen.',
    giveOne: '1 dieser Projekte hat schon {hours} h direkt auf dem Projekt. Wohin sollen sie?',
    giveMany:
      '{count} dieser Projekte haben schon {hours} h direkt auf dem Projekt. Wohin sollen sie?',
    giveMoveTo: 'Stunden jedes Projekts verschieben auf'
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
