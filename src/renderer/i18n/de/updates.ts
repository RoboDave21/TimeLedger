/** German texts of updates: Einstellungen > Updates and the "ready" question. */
import type { Messages } from '../types'

export const updates: Messages['updates'] = {
  intro:
    'TimeLedger sucht selbst nach einer neuen Version und installiert sie erst, wenn du es sagst. Ein Update verändert deine Daten nie.',
  version: 'Version',
  programVersion: 'TimeLedger {version}',
  screenVersion: 'Oberfläche {version} (ein kleines Update)',
  status: 'Status',
  states: {
    notSetUp: 'Updates sind in dieser Kopie nicht eingerichtet',
    ready: 'Version {version} ist bereit',
    downloading: 'Version {version} wird geladen…',
    checking: 'Wird gesucht…',
    error: 'Suche nach Updates fehlgeschlagen',
    upToDate: 'Aktuell',
    notChecked: 'Noch nicht gesucht'
  },
  lastChecked: {
    never: 'Noch nicht gesucht',
    today: 'Zuletzt gesucht heute um {time}',
    yesterday: 'Zuletzt gesucht gestern um {time}',
    date: 'Zuletzt gesucht am {date} um {time}'
  },
  notSetUpHint:
    'Nur eine aus einem Release installierte Kopie sucht nach Updates. Diese Kopie wurde auf diesem PC gebaut.',
  errorHint:
    'Keine Verbindung, oder ein Download kam unvollständig an. Beim nächsten Start wird es wieder versucht.',
  checkNow: 'Jetzt suchen',
  restart: 'Neu starten',
  installRestart: 'Installieren und neu starten',
  later: 'Später',
  nothingReady: 'Noch nichts zu installieren: Der Knopf geht, sobald eine neue Version bereit ist.',
  busy: 'Eine Suche oder ein Download läuft.',
  auto: 'Beim Start automatisch nach Updates suchen',
  autoHint: 'Aus: Nur „Jetzt suchen“ sucht.',
  previewVersion: 'Browser-Vorschau',
  previewOnly: 'Nur in der Desktop-App: Die Browser-Vorschau hat keine Updates.',
  prompt: {
    title: 'Version {version} ist bereit',
    install:
      'Jetzt installieren und TimeLedger neu starten? Deine Änderungen werden vorher gespeichert. Später: Es wird beim nächsten Schließen von TimeLedger von selbst installiert.',
    restart:
      'TimeLedger neu starten, um sie zu verwenden? Deine Änderungen werden vorher gespeichert. Später: Sie wird beim nächsten Start von TimeLedger verwendet.'
  },
  saveFailed:
    'Nicht neu gestartet: Deine letzten Änderungen konnten nicht gespeichert werden. Prüfe den Datenordner und versuche es noch einmal.'
}
