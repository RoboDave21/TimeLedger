/** German texts der Schreibweisen eines Empfängers in SAP (AG / MAG). */
import type { Messages } from '../types'

export const spellings: Messages['spellings'] = {
  term: 'Schreibweisen in SAP',
  untilLine: 'bis {month} {code}',
  tipRange: '{code} · {range} · {hours} h',
  tipSince: 'seit {month}',
  tipNoHours: '{code} · {range} · keine Stunden',
  colSpelling: 'Schreibweise',
  colFrom: 'gilt ab',
  colHours: 'Stunden in der Zeit',
  fromStart: 'von Anfang an',
  addEarlier: 'Frühere Schreibweise',
  addEarlierTip:
    'Eine Schreibweise, die SAP früher hatte - zum Beispiel ohne „M“ vorne. Danach wählst du, ab welchem Monat die nächste gilt.',
  codeLabel: 'Frühere Schreibweise',
  codeMissing: 'Gib die frühere Schreibweise ein oder entferne die Zeile.',
  monthLabel: 'Monat, ab dem {code} gilt',
  monthPart: 'Monat',
  yearPart: 'Jahr',
  remove: 'Schreibweise {code} entfernen',
  hint: '„Für SAP kopieren“ nimmt in jedem Monat die Schreibweise, die dann galt. Alle gehören zu diesem einen Projekt.',
  bar: 'Schreibweisen über die Zeit',
  untilDate: 'bis {date}',
  fromDate: 'ab {date}',
  receiverTip: 'Schreibweise bis {month} – heute {code}',
  newCode: 'neue Schreibweise ab {month} – {earlier} bleibt für {before} und früher',
  newCodePlain: 'bei dir {code} - wird wie in SAP geschrieben',
  earlier: 'frühere Schreibweise {code} bis {month} wird gemerkt',
  learnAllKnown:
    'Diese {count} Dateien sind schon übernommen ({range}). An den Stunden ändert sich nichts.',
  learnAllKnownOne:
    'Diese Datei ist schon übernommen ({range}). An den Stunden ändert sich nichts.',
  learnHint:
    'Nur die Schreibweisen lernen: TimeLedger merkt sich aus diesen Dateien, wann SAP welche Schreibweise hatte (AG / MAG) - keine Stunde ändert sich.',
  learnButton: 'Nur die Schreibweisen lernen',
  learnCount: '{count} Projekte bekommen ihre Schreibweisen in SAP.',
  learnCountOne: '1 Projekt bekommt seine Schreibweisen in SAP.',
  learnedNote: 'Schreibweisen für {count} Projekte gelernt. Die Stunden sind gleich geblieben.',
  learnedNoteOne: 'Schreibweisen für 1 Projekt gelernt. Die Stunden sind gleich geblieben.'
}
