/** German texts of the project list import (glossary: docs/features/languages.md). */
import type { Messages } from '../types'

export const projectList: Messages['projectList'] = {
  title: 'Projektliste importieren',
  intro:
    'Wähle die Textdateien mit deinen Projekten, z. B. die Angebots- (AG) und die Ausführungsliste (AF) - auch mehrere auf einmal.',
  format: 'Eine Zeile pro Projekt: AG123456_010_Name oder AF123456_Name.',
  choose: 'Dateien auswählen...',
  reading: 'Dateien werden gelesen...',
  pasteInstead: 'Stattdessen Text einfügen',
  hidePaste: 'Textfeld ausblenden',
  pasteLabel: 'Projektliste als Text',
  pastePlaceholder: 'Füge hier die Zeilen deiner Projektliste ein',
  showPreview: 'Vorschau zeigen',
  readFailed: 'Die Dateien konnten nicht gelesen werden: {error}',
  pasted: 'Eingefügter Text',
  chooseOther: 'Andere Dateien auswählen',
  cancel: 'Abbrechen',
  rows: {
    files: 'In den Dateien',
    new: 'Neu',
    named: 'Ohne Namen',
    existing: 'Schon vorhanden',
    tidied: 'Kleine Schreibfehler'
  },
  recognised: '{count} Projekte erkannt',
  recognisedOne: '1 Projekt erkannt',
  perFile: '{file}: {count}',
  newValue: '{count} Projekte - werden archiviert angelegt',
  newValueOne: '1 Projekt - wird archiviert angelegt',
  newNone: 'keine - du hast schon jedes Projekt aus der Liste',
  newHint:
    'Du findest sie in Projekte über die Suche und beim „Projekt hinzufügen“ in der Stundenerfassung: Wählst du eins aus, ist es wieder aktiv.',
  categoryFirst: 'Kategorie für {kind}',
  categoryNext: 'für {kind}',
  subQuestion:
    'Sollen die {count} neuen {prefix}-Projekte diese Unterpositionen bekommen: {names}?',
  subQuestionOne: 'Soll das neue {prefix}-Projekt diese Unterpositionen bekommen: {names}?',
  subYes: 'Ja',
  subNo: 'Nein',
  noSubPositions:
    'Für {kind} sind noch keine Unterpositionen eingetragen (Einstellungen > Unterpositionen) - sie werden ohne angelegt.',
  namedValue: '{count} Projekte ohne Namen bekommen den Namen aus der Liste',
  namedValueOne: '1 Projekt ohne Namen bekommt den Namen aus der Liste',
  namedDetail: 'sonst ändert sich nichts (Empfänger, Kategorie, Status, Unterpositionen)',
  showNamed: 'Projekte zeigen',
  hideNamed: 'Projekte ausblenden',
  getsName: 'bekommt den Namen',
  existingValue: '{count} Projekte - bleiben, wie sie sind (Name, Empfänger, Kategorie)',
  existingValueOne: '1 Projekt - bleibt, wie es ist (Name, Empfänger, Kategorie)',
  viaM: 'davon {count} mit oder ohne „M“ am Anfang gefunden',
  viaMOne: 'davon 1 mit oder ohne „M“ am Anfang gefunden',
  showMatches: 'Zuordnung zeigen',
  hideMatches: 'Zuordnung ausblenden',
  fromListIs: 'aus der Liste ist dein',
  tidiedValue:
    '{count} Zeilen mit Leerzeichen statt „_“ oder doppelten Leerzeichen - richtig gelesen',
  tidiedValueOne: '1 Zeile mit Leerzeichen statt „_“ oder doppelten Leerzeichen - richtig gelesen',
  showLines: 'Zeilen zeigen',
  hideLines: 'Zeilen ausblenden',
  andMore: '... und {count} weitere',
  problemsTitle: '{count} Zeilen, die du dir ansehen solltest',
  problemsTitleOne: '1 Zeile, die du dir ansehen solltest',
  columns: { file: 'Datei', line: 'Zeile', text: 'In der Datei', outcome: 'Was passiert' },
  showAllProblems: 'Alle {count} zeigen',
  outcomes: {
    skipped: 'übersprungen',
    unrecognised: 'nicht erkannt',
    notTwice: 'nicht doppelt angelegt',
    nameInNotes: 'Name kommt in die Notiz'
  },
  reasons: {
    placeholder: 'keine Projektnummer',
    incomplete: 'Nummer unvollständig',
    tooLong: 'Nummer zu lang',
    noName: 'kein Name',
    unrecognised: 'beginnt nicht mit einer AG- oder AF-Nummer',
    sameNumber: 'gleiche Nummer wie {place}',
    sameNumberExists: 'gleiche Nummer wie {place} - das Projekt hast du schon',
    sameNumberOtherName: 'gleiche Nummer wie {place} „{name}“, anderer Name'
  },
  placeLine: 'Zeile {line}',
  placeFileLine: '{file}, Zeile {line}',
  nothingRecognised:
    'Keine Projektzeile erkannt. Eine Zeile sieht so aus: AG123456_010_Name oder AF123456_Name.',
  footerNote:
    'Neue Projekte werden archiviert angelegt. Projekte, die du schon hast, bleiben, wie sie sind - nur eins ohne Namen bekommt den Namen aus der Liste.',
  apply: '{count} Projekte übernehmen',
  applyOne: '1 Projekt übernehmen',
  applyNone: 'Nichts zu übernehmen',
  applyNames: '{count} Namen übernehmen',
  applyNamesOne: '1 Namen übernehmen',
  applyPlain: 'Übernehmen',
  answerFirst: 'Wähle erst oben Ja oder Nein zu den Unterpositionen.',
  applied: '{count} Projekte übernommen',
  appliedOne: '1 Projekt übernommen',
  namedApplied: '{count} Projekte haben ihren Namen bekommen',
  namedAppliedOne: '1 Projekt hat seinen Namen bekommen',
  doneBanner:
    '{count} Projekte übernommen, archiviert. In Projekte findest du sie über die Suche oder den Filter „Archiviert“.',
  doneBannerOne:
    '1 Projekt übernommen, archiviert. In Projekte findest du es über die Suche oder den Filter „Archiviert“.',
  doneNamed: '{count} Projekte ohne Namen haben den Namen aus der Liste bekommen.',
  doneNamedOne: '1 Projekt ohne Namen hat den Namen aus der Liste bekommen.',
  openProjects: 'Projekte öffnen',
  otherNamesNote: 'In der Projektliste auch als: {names}'
}
