/**
 * English texts of the spellings of a receiver in SAP (AG100123 until
 * 03/2025, MAG100123 since 04/2025): the quiet line in the project list and
 * its tooltip, the area in the project dialog, the booking table's lines and
 * the SAP bookings import (its rows and "Only learn the spellings").
 */
export const spellings = {
  term: 'Spellings in SAP',
  /** Project list: quiet line under the receiver ("until 03/2025 AG100123"). */
  untilLine: 'until {month} {code}',
  tipRange: '{code} · {range} · {hours} h',
  tipSince: 'since {month}',
  tipNoHours: '{code} · {range} · no hours',
  /** Project dialog. */
  colSpelling: 'Spelling',
  colFrom: 'Applies from',
  colHours: 'Hours in its months',
  fromStart: 'from the beginning',
  addEarlier: 'Earlier spelling',
  addEarlierTip:
    'A spelling SAP had before - for example without the "M" in front. Then choose from which month the one after it applies.',
  codeLabel: 'Earlier spelling',
  codeMissing: 'Type the earlier spelling or remove its row.',
  monthLabel: 'Month from which {code} applies',
  monthPart: 'Month',
  yearPart: 'Year',
  remove: 'Remove spelling {code}',
  hint: '"Copy for SAP" uses in each month the spelling that applied then. They all belong to this one project.',
  bar: 'Spellings over time',
  /** Booking table: the two lines of a period across a change. */
  untilDate: 'until {date}',
  fromDate: 'from {date}',
  receiverTip: 'Spelling until {month} – today {code}',
  /** SAP bookings import: what a row says. */
  newCode: 'new spelling from {month} – {earlier} stays for {before} and earlier',
  newCodePlain: 'yours was {code} - takes the SAP spelling',
  earlier: 'earlier spelling {code} until {month} is remembered',
  /** "Only learn the spellings". */
  learnAllKnown:
    'These {count} files are imported already ({range}). Nothing changes on the hours.',
  learnAllKnownOne: 'This file is imported already ({range}). Nothing changes on the hours.',
  learnHint:
    'Only learn the spellings: TimeLedger remembers from these files which spelling SAP had when (AG / MAG) - no hour changes.',
  learnButton: 'Only learn the spellings',
  learnCount: '{count} projects get their spellings in SAP.',
  learnCountOne: '1 project gets its spellings in SAP.',
  learnedNote: 'Spellings learned for {count} projects. The hours are unchanged.',
  learnedNoteOne: 'Spellings learned for 1 project. The hours are unchanged.'
}
