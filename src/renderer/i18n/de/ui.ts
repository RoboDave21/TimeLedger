/** German texts built into the ui and shared domain components. */
import type { Messages } from '../types'

export const ui: Messages['ui'] = {
  search: 'Suchen...',
  noResults: 'Keine Treffer',
  dismiss: 'Ausblenden',
  closePanel: 'Bereich schließen',
  notifications: 'Benachrichtigungen',
  dismissNotification: 'Benachrichtigung schließen',
  hoursHint: 'Stunden eingeben, z. B. 8, 8,5 oder 8:30',
  clockHint: 'Uhrzeit eingeben, z. B. 7:30, 0730 oder 7',
  loading: 'Lädt',
  keys: { ctrl: 'Strg', shift: 'Umschalt' },
  save: {
    saved: 'Gespeichert',
    saving: 'Speichert...',
    notSaved: 'Nicht gespeichert',
    savedTip: 'Alle Änderungen gespeichert',
    errorTip: 'Nicht gespeichert - das letzte Speichern ist fehlgeschlagen',
    retryLabel: 'Speichern erneut versuchen'
  },
  projects: {
    pinned: 'Angeheftet',
    recent: 'Zuletzt verwendet',
    noCategory: 'Ohne Kategorie',
    search: 'Name oder Code suchen...',
    noMatch: 'Kein passendes Projekt',
    listLabel: 'Projekte',
    create: 'Projekt „{name}“ anlegen',
    addProject: 'Projekt hinzufügen',
    archived: 'archiviert',
    archivedSuffix: '{label} - archiviert',
    newTitle: 'Neues Projekt',
    editTitle: 'Projekt bearbeiten',
    createButton: 'Projekt anlegen',
    name: 'Name',
    nameMissing: 'Name eingeben',
    code: 'SAP-Code',
    codeHint: 'PSP-Element oder Kostenstelle; kann später ergänzt werden.',
    category: 'Kategorie',
    pinnedOption: 'Angeheftet (wird immer zuerst angeboten)'
  }
}
