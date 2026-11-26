/** German texts of the SAP bookings import with many files (see en/sapBookingsMany.ts). */
import type { Messages } from '../types'

export const sapBookingsMany: Messages['sapBookingsMany'] = {
  summary: '{files} Dateien · {periods} Zeiträume · {hours} h',
  summaryOne: '1 Datei · {hours} h',
  choicesLabel: 'Für alle Dateien',
  unknownCount: '{count} Empfänger kennt TimeLedger noch nicht - {hours} h',
  unknownCountOne: '1 Empfänger kennt TimeLedger noch nicht - {hours} h',
  unknownNone: 'TimeLedger kennt alle Empfänger.',
  unknownChoiceLabel: 'Was mit allen Empfängern passiert, die TimeLedger nicht kennt',
  unknownAll: { create: 'Nur mit Nummer anlegen', skip: 'Alle überspringen' },
  unknownCreateHint:
    'Neue Projekte bekommen nur ihren Empfänger, solange kein Name angegeben ist - benennen kannst du sie später unter Projekte.',
  unknownMixed: 'in manchen Zeiträumen einzeln gewählt',
  existingCount: 'In {count} Zeiträumen stehen schon {hours} h auf Projekten.',
  existingCountOne: 'In 1 Zeitraum stehen schon {hours} h auf Projekten.',
  existingNone: 'In diesen Zeiträumen stehen noch keine Stunden auf Projekten.',
  modeLabel: 'Schon eingetragene Stunden, in allen Zeiträumen',
  tableLabel: 'Zeiträume der SAP-Dateien',
  columns: {
    period: 'Zeitraum',
    document: 'Beleg',
    lines: 'Zeilen',
    hours: 'SAP-Stunden',
    projects: 'Projekte',
    worked: 'Gearbeitet',
    state: 'Stand'
  },
  periodWeek: 'KW {week} {year}',
  noPeriod: 'Kein Zeitraum',
  projects: '{fresh} neu · {known} bekannt',
  projectsKnown: '{known} bekannt',
  state: {
    ok: 'ok',
    noWorked: 'noch keine Arbeitszeiten',
    noPeriod: 'Zeitraum wählen',
    overlaps: 'überschneidet sich',
    nothing: 'nichts einzutragen',
    skipped: 'schon importiert'
  },
  earlierReplaced: 'schon importiert',
  twoFiles: '{count} Dateien werden addiert',
  expand: 'Einzelheiten zu {period} zeigen',
  collapse: 'Einzelheiten zu {period} ausblenden',
  noWorked:
    'Noch keine Arbeitszeiten - erst die SAP-Zeitnachweise importieren, sonst wird nach dem Soll verteilt.',
  noWorkedCount:
    '{count} Zeiträume haben noch keine Arbeitszeiten - erst die SAP-Zeitnachweise importieren, sonst wird dort nach dem Soll verteilt.',
  overList: 'Mehr auf Projekten als gearbeitet (wird trotzdem übernommen): {periods}',
  overItem: '{period} {hours} h',
  nameSaid:
    'Der Dateiname nennt KW {week}, die Buchungstexte eine andere Woche - die Buchungstexte gelten.',
  documents: 'Beleg {numbers}',
  sources: 'Dateien: {files}',
  removeOne: 'Datei aus diesem Import entfernen',
  removeMany: 'Die {count} Dateien aus diesem Import entfernen: {files}',
  removeColumn: 'Entfernen'
}
