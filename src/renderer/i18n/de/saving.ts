/**
 * German texts of saving safely: closing with unsaved changes, files changed
 * outside TimeLedger (OneDrive), the data folder that cannot be used, and the
 * actions refused while saving fails.
 */
import type { Messages } from '../types'

export const saving: Messages['saving'] = {
  refused: {
    move: 'Das Speichern ist fehlgeschlagen, darum wurde der Datenordner nicht verschoben - im neuen Ordner würden deine letzten Änderungen fehlen. Bring zuerst das Speichern in Ordnung („Erneut versuchen“ links unten) oder sichere die Änderungen mit „Alles in eine Datei exportieren...“.',
    backup:
      'Das Speichern ist fehlgeschlagen, darum wurde keine Sicherung des Datenordners angelegt - ihr würden deine letzten Änderungen fehlen. Bring zuerst das Speichern in Ordnung („Erneut versuchen“ links unten) oder sichere die Änderungen mit „Alles in eine Datei exportieren...“.'
  },
  close: {
    savingTitle: 'Speichert noch...',
    savingText:
      'TimeLedger schreibt deine Änderungen noch. Das Fenster schließt sich, sobald das fertig ist.',
    failedTitle: 'Deine letzten Änderungen sind nicht gespeichert',
    failedText:
      'TimeLedger konnte nicht speichern. Wenn du jetzt schließt, gehen die Änderungen seit dem letzten Speichern verloren.',
    reason: 'Grund: {reason}',
    retry: 'Erneut versuchen',
    keepMine: 'Meine Fassung speichern',
    rescue: 'Rettungskopie speichern...',
    rescued:
      'Rettungskopie gespeichert: {path}. Später zurückholen mit Einstellungen › Daten › „Aus einer Sicherungsdatei importieren...“.',
    closeAnyway: 'Trotzdem schließen',
    keepWorking: 'Weiterarbeiten',
    rescueFileName: 'TimeLedger-Rettungskopie-{date}.json'
  },
  conflict: {
    title: 'Außerhalb von TimeLedger geändert',
    text: '{files} wurde(n) auf dem Datenträger geändert, nachdem TimeLedger sie gelesen hat - wahrscheinlich von TimeLedger auf deinem anderen PC, über OneDrive abgeglichen. TimeLedger hat sie nicht überschrieben und speichert nichts, bis du entscheidest.',
    copies: 'Deine Fassung liegt daneben: {copies}.',
    reload: 'Vom Datenträger neu laden',
    reloadHint:
      'Zeigt, was jetzt auf dem Datenträger ist. Deine Änderungen hier seitdem werden verworfen (die Kopie neben den Dateien behält sie).',
    keepMine: 'Meine Fassung behalten',
    keepMineHint:
      'Schreibt deine Fassung über die Dateien auf dem Datenträger; was dort geändert wurde, ist dann weg (die Sicherung vom heutigen Start hat es noch).',
    later: 'Später entscheiden',
    reloadFailed: 'Neu laden fehlgeschlagen: {error}'
  },
  indicator: {
    conflict: 'Anderswo geändert',
    conflictTip: 'Dateien wurden außerhalb von TimeLedger geändert - klicken zum Entscheiden'
  },
  errors: {
    pointerDamaged:
      'Die Datei, die sagt, wo dein Datenordner ist, kann nicht gelesen werden: {path}. TimeLedger ist nicht mit einem leeren Ordner gestartet. Wähle deinen Datenordner noch einmal.',
    folderMissing:
      'Dein Datenordner ist nicht da: {path}. Ist das Laufwerk angeschlossen, oder ist OneDrive mit dem Abgleich noch nicht fertig? Dann versuch es noch einmal - oder wähle einen anderen Ordner.',
    folderGone:
      'Dein Datenordner ist nicht mehr da: {path}. Ist das Laufwerk noch angeschlossen? TimeLedger legt ihn nicht neu an; deine Änderungen bleiben ungespeichert, bis er wieder da ist.',
    conflict: 'Außerhalb von TimeLedger geänderte Dateien: {files}.',
    targetNewer:
      'Dieser Ordner enthält Daten einer neueren TimeLedger-Version. Aktualisiere zuerst TimeLedger. Es wurde nichts geändert.',
    targetInvalid:
      'Dieser Ordner enthält TimeLedger-Daten, aber {file} enthält einen Wert, den TimeLedger nie schreibt, bei: {place}. Es wurde nichts geändert.',
    targetUnreadable:
      'Dieser Ordner enthält TimeLedger-Daten, aber {file} kann nicht gelesen werden. Es wurde nichts geändert.',
    targetPartial:
      'Dieser Ordner enthält einige TimeLedger-Dateien, aber keinen vollständigen Datenordner (meta.json fehlt). Es wurde nichts geändert. Wähle einen leeren Ordner oder einen vollständigen TimeLedger-Datenordner.',
    targetForeign:
      'Dieser Ordner enthält schon andere Dateien. Wähle einen leeren Ordner (im Dialog kannst du einen anlegen) oder einen Ordner mit TimeLedger-Daten. Es wurde nichts geändert.'
  },
  loadError: {
    chooseFolder: 'Anderen Ordner wählen...'
  },
  loaded: {
    title: 'Einige Datendateien enthalten Werte, die TimeLedger nie schreibt',
    text: 'Deine Daten wurden trotzdem geöffnet, wie bisher. Wo: {places}. Vor dem nächsten Speichern wird eine Sicherung des Datenordners angelegt (in seinem Ordner „backups“). Wenn Zahlen falsch aussehen, vergleiche mit einer früheren Sicherung.'
  }
}
