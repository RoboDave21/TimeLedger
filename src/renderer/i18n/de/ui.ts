/** German texts built into the ui and shared domain components. */
import type { Messages } from '../types'

export const ui: Messages['ui'] = {
  search: 'Suchen...',
  noResults: 'Keine Treffer',
  dismiss: 'Ausblenden',
  closePanel: 'Bereich schließen',
  notifications: 'Benachrichtigungen',
  dismissNotification: 'Benachrichtigung schließen',
  hoursHint: 'Stunden von 0 bis {max} eingeben, z. B. 8, 8,5 oder 8:30.',
  signedHoursHint: 'Stunden von -{max} bis {max} eingeben, z. B. 8, -2,5 oder 8:30.',
  numberHint: 'Eine ganze Zahl von {min} bis {max} eingeben.',
  clockHint: 'Uhrzeit eingeben, z. B. 7:30, 0730 oder 7.',
  refused: 'Nicht gespeichert.',
  profileGap: {
    text: 'Im Profil fehlt: {fields}. Diese Angaben stehen in jeder SAP-Zeile.',
    open: 'Profil öffnen'
  },
  loading: 'Lädt',
  fileDrop: {
    dropFile: 'Datei hier ablegen',
    dropFiles: 'Dateien hier ablegen',
    wrongType: 'Diese Datei passt hier nicht - erwartet: {types}.',
    tooMany: 'Hier bitte nur eine Datei ablegen.',
    tooManyMax: 'Hier bitte höchstens {count} Dateien auf einmal ablegen.'
  },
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
    now: 'Jetzt',
    noCategory: 'Ohne Kategorie',
    search: 'Name oder Empfänger suchen...',
    noMatch: 'Kein passendes Projekt',
    listLabel: 'Projekte',
    create: 'Projekt „{name}“ anlegen',
    addProject: 'Projekt hinzufügen',
    archived: 'archiviert',
    archivedSuffix: '{label} - archiviert',
    unnamedTitle: '{code} - noch ohne Namen',
    newTitle: 'Neues Projekt',
    editTitle: 'Projekt bearbeiten',
    createButton: 'Projekt anlegen',
    name: 'Name',
    nameMissing: 'Namen oder Empfänger eingeben',
    nameHint:
      'Darf leer bleiben, wenn der Empfänger angegeben ist - das Projekt zeigt dann seinen Empfänger.',
    code: 'Empfänger',
    codeHint:
      'SAP-Empfänger: PSP-Element oder Kostenstelle. Kann später ergänzt werden, ohne ihn kann SAP die Stunden aber nicht buchen.',
    category: 'Kategorie',
    colour: 'Farbe',
    likeCategory: 'Wie Kategorie'
  }
}
