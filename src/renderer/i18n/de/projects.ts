/** German texts of the Projects screen and its categories dialog. */
import type { Messages } from '../types'

export const projects: Messages['projects'] = {
  search: 'Name, Empfänger',
  searchLabel: 'Projekte suchen',
  filterLabel: 'Welche Projekte',
  filter: {
    active: 'Aktiv',
    archived: 'Archiviert',
    all: 'Alle',
    unnamed: 'Ohne Namen',
    noReceiver: 'Ohne Empfänger',
    unnamedSubs: 'Unterpositionen ohne Namen'
  },
  unnamed: {
    countOne: '1 Projekt hat noch keinen Namen, nur einen Empfänger.',
    count: '{count} Projekte haben noch keinen Namen, nur einen Empfänger.',
    showOnly: 'Nur diese zeigen',
    showAll: 'Wieder alle zeigen'
  },
  unnamedSubs: {
    countOne: '1 Projekt hat Unterpositionen ohne Namen.',
    count: '{count} Projekte haben Unterpositionen ohne Namen.'
  },
  newProject: 'Neues Projekt',
  categoryFilter: {
    all: 'Alle Kategorien',
    several: '{count} Kategorien',
    label: 'Kategoriefilter: {current}',
    menu: 'Kategorien zeigen',
    edit: 'Kategorien bearbeiten…'
  },
  listLabel: 'Projekte',
  columns: {
    name: 'Name',
    code: 'Empfänger',
    codeTip: 'SAP-Empfänger: PSP-Element oder Kostenstelle',
    hours: 'Stunden',
    hoursTip: 'Alle Stunden, die dem Projekt je zugewiesen wurden (einzelne Tage und ganze Wochen)',
    lastUsed: 'Zuletzt',
    lastUsedTip: 'Letzter Tag mit Stunden auf dem Projekt',
    actions: 'Aktionen'
  },
  sortedAsc: 'aufsteigend sortiert',
  sortedDesc: 'absteigend sortiert',
  countOne: '1 Projekt',
  countMany: '{count} Projekte',
  moreRows: '{shown} von {total} angezeigt.',
  showAllRows: 'Alle {total} zeigen',
  noCategory: 'Ohne Kategorie',
  collapseGroup: '{category} zuklappen',
  expandGroup: '{category} aufklappen',
  neverUsed: 'nie',
  neverUsedTip: 'Noch keine Stunden zugewiesen',
  archivedBadge: 'Archiviert',
  missingCode:
    'Noch kein Empfänger - dieses Projekt kann erst in SAP gebucht werden, wenn es einen hat.',
  sameCode:
    'Möglicher Doppelgänger: gleicher Empfänger wie {names}. Nur ein Hinweis - das kann so gewollt sein.',
  sameName:
    'Möglicher Doppelgänger: Ein anderes Projekt dieser Kategorie hat denselben Namen. Nur ein Hinweis - das kann so gewollt sein.',
  merge: {
    hint: 'Gleiche Nummer wie {code}',
    button: 'Zusammenlegen…',
    hintTip:
      '{code} ist dasselbe SAP-Projekt in einer anderen Schreibweise: SAP hat bei einer Umstellung ein „M“ vorangestellt. Zusammenlegen macht daraus ein Projekt mit beiden Schreibweisen - nichts geht verloren.',
    menu: 'Mit {code} zusammenlegen…',
    title: 'Projekte zusammenlegen',
    description:
      'Beide sind ein SAP-Projekt in zwei Schreibweisen. Danach gibt es ein Projekt; „Für SAP kopieren“ nimmt in jedem Monat die Schreibweise, die dann galt.',
    newer: 'Neuere Schreibweise',
    older: 'Ältere Schreibweise',
    unnamed: 'noch ohne Namen',
    hours: '{hours} h insgesamt',
    noHours: 'Noch keine Stunden',
    months: 'Stunden {range}',
    booked: '{hours} h in SAP gebucht',
    notBooked: 'Nichts in SAP gebucht',
    note: 'Notiz',
    noNote: 'Keine Notiz',
    keepTitle: 'Was bleibt',
    allSame: 'Name, Kategorie, Farbe und Notiz sind gleich - nichts zu wählen.',
    colourLike: 'wie Kategorie',
    bothNotes: 'Beide',
    resultTitle: 'Ergebnis',
    result: 'Ein Projekt: {name} · {spellings} · {hours} h',
    spellingUntil: '{code} bis {month}',
    spellingSince: '{code} seit {month}',
    spellingBetween: '{code} {range}',
    overlap:
      '{older} hat auch ab {month} Stunden ({hours} h). Der Wechsel kommt auf {month}, wo {newer} beginnt: Diese Stunden werden dann als {newer} gebucht.',
    moves:
      'Alle Stunden, „Ganze Woche“ und SAP-Buchungen von {older} gehen darauf über; Stunden beider am selben Tag werden addiert. {older} wird danach entfernt.',
    later: 'Die Monate kannst du danach im Projekt unter „Schreibweisen in SAP“ ändern.',
    confirm: 'Zusammenlegen',
    done: '„{name}“ zusammengelegt: ein Projekt mit beiden Schreibweisen.'
  },
  actions: {
    edit: 'Bearbeiten',
    archive: 'Archivieren',
    restore: 'Wiederherstellen',
    delete: 'Löschen',
    menu: 'Aktionen für {name}'
  },
  archived: '„{name}“ archiviert - wird beim Zuweisen von Stunden nicht mehr angeboten.',
  restored: '„{name}“ wiederhergestellt.',
  deleted: '„{name}“ gelöscht.',
  undo: 'Rückgängig',
  cannotDeleteTitle: '„{name}“ kann nicht gelöscht werden',
  cannotDeleteText:
    'Auf dieses Projekt sind Stunden oder SAP-Buchungen erfasst; Löschen würde vergangene Zahlen ändern. Archiviere es stattdessen: Es wird beim Zuweisen von Stunden nicht mehr angeboten, seine Stunden bleiben erhalten.',
  cannotDeleteArchived:
    'Auf dieses Projekt sind Stunden oder SAP-Buchungen erfasst, daher bleibt es bestehen. Es ist bereits archiviert und wird beim Zuweisen von Stunden nicht mehr angeboten.',
  archiveInstead: 'Stattdessen archivieren',
  emptyTitle: 'Noch keine Projekte',
  emptyText:
    'Projekten weist du deine Stunden zu: Lege das erste an oder übernimm sie aus deiner alten Excel-Arbeitsmappe.',
  toImport: 'Zum Import',
  noMatchTitle: 'Keine passenden Projekte',
  noMatchText: 'Versuche eine andere Suche oder zeige alle Projekte, auch archivierte.',
  showAll: 'Alle Projekte zeigen',
  noMatchInSelection: 'Keine Projekte in dieser Auswahl',
  noMatchInSelectionText:
    'Die gewählten Kategorien haben keine Projekte, die zur Suche und zu „Welche Projekte“ passen.',
  categories: {
    title: 'Kategorien',
    description:
      'Kategorien gruppieren deine Projekte. Ihre Reihenfolge hier gilt überall in der App.',
    name: 'Name der Kategorie',
    colour: 'Farbe von {name}',
    colourList: 'Farben',
    colours: {
      slate: 'Schiefergrau',
      violet: 'Violett',
      cyan: 'Cyan',
      amber: 'Bernstein',
      pink: 'Pink',
      blue: 'Blau',
      teal: 'Petrol',
      olive: 'Oliv',
      rose: 'Rosé',
      brown: 'Braun',
      custom: 'Aktuelle Farbe'
    },
    moveUp: 'Nach oben',
    moveDown: 'Nach unten',
    delete: 'Kategorie löschen',
    add: 'Kategorie hinzufügen',
    newName: 'Neue Kategorie',
    notEmpty:
      '„{name}“ enthält noch Projekte ({count}). Um die Kategorie zu löschen, verschiebe zuerst ihre Projekte in eine andere Kategorie.',
    nameMissing: 'Eine Kategorie braucht einen Namen.',
    deleted: 'Kategorie „{name}“ gelöscht.',
    done: 'Fertig'
  }
}
