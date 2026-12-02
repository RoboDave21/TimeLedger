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
  sameCode: 'Gleicher Empfänger wie: {names}',
  sameName: 'Ein anderes Projekt dieser Kategorie hat denselben Namen.',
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
