/** English texts of the SAP bookings import (Import > SAP bookings). */
export const sapBookings = {
  title: 'Import SAP bookings',
  intro:
    'Choose the list of what you booked in SAP - for a month or a calendar week. Many files at once are fine (up to 400) - each for its period; files for the same week add up. TimeLedger spreads the hours over the weeks by your worked hours.',
  format: 'The SAP list export as text (.TXT, also .XLS): one line per receiver with the hours.',
  choose: 'Choose files...',
  reading: 'Reading the files...',
  pasteInstead: 'Paste text instead',
  hidePaste: 'Hide text field',
  pasteLabel: 'SAP bookings as text',
  pastePlaceholder: 'Paste the lines of the SAP list here',
  showPreview: 'Show preview',
  readFailed: 'The files could not be read: {error}',
  pasted: 'Pasted text',
  chooseOther: 'Choose other files',
  cancel: 'Cancel',
  fileSummary: '{count} lines · {hours} h',
  fileSummaryOne: '1 line · {hours} h',
  nothingRecognised: 'No booking lines found in this file. Is it the SAP list of booked hours?',
  rows: {
    period: 'Booked for',
    unknown: 'Without project',
    existing: 'Already entered',
    notes: 'Good to know'
  },
  periodKindLabel: 'Booked for a month or a calendar week',
  periodKinds: { month: 'Month', week: 'Calendar week' },
  monthLabel: 'Month',
  yearLabel: 'Year',
  weekLabel: 'Calendar week',
  chooseMonth: 'Choose...',
  fromFileName: 'recognised from the file name - please check',
  fromText: 'recognised from the booking text - please check',
  notRecognised: 'not recognised - please choose',
  weekHint: 'For a calendar week: week and year; the hours then all go into this week.',
  weekSplit:
    'This week spans two months: the hours are split between its two parts by your worked hours.',
  monthSplit: '{week} → {parts}',
  monthSplitPart: '{month} {hours}',
  edgeStart: '{month} starts here on {date} - {days} belong to {week}',
  edgeStartOne: '{month} starts here on {date} - {days} belongs to {week}',
  edgeEnd: '{month} ends here on {date} - {days} belong to {week}',
  edgeEndOne: '{month} ends here on {date} - {days} belongs to {week}',
  overlaps:
    'This period covers some of the same days as {file}. Choose another period for one of the two files.',
  unknownChoiceLabel: 'What happens with {receiver}',
  unknownCreate: 'Create project',
  unknownSkip: 'Skip',
  unknownNameLabel: 'Name of the new project',
  unknownNamePlaceholder: 'Name (empty = only {code})',
  unknownWithSub: 'with sub-position {names}',
  unknownWithSubs: 'with sub-positions {names}',
  unknownSkipped: 'these {hours} h do not go into TimeLedger',
  periodIn: { month: 'in {name}', week: 'in week {week} {year}' },
  existingValue: '{periodIn} there are already {hours} on projects.',
  existingNone: '{periodIn} there are no hours on projects yet.',
  modeLabel: 'Hours already entered',
  modes: { replace: 'Replace with SAP', keep: 'Keep' },
  removed: 'These {hours} go; SAP’s hours take their place.',
  kept: 'They stay; SAP’s hours are added on top.',
  idleKept: 'They stay - no booking line was read, so nothing is replaced.',
  copyOf: '{file} is the same document as {other} - counted once.',
  conflict:
    '{file} has the document number {documentNo} of {other}, but other lines. Remove the wrong file - until then nothing can be taken over.',
  knownKept: 'Imported before, kept: {files}. Only the new documents next to them are taken over.',
  notEntered: '{receiver}: {hours} h in total - nothing to enter',
  corrections: '{count} correction lines with negative hours - netted per receiver',
  earlierReplace:
    'Already imported - the earlier import of this period is replaced, without a correcting entry.',
  earlierKeep:
    'Already imported - with "Keep" this period stays as it is; nothing is entered twice.',
  correctionsOne: '1 correction line with negative hours - netted per receiver',
  personnel: 'Personnel number in the file: {numbers} - yours (Settings > Profile): {own}',
  tableTitle: 'How the hours go into the weeks',
  tableHint: {
    worked:
      'spread by your worked hours · each row adds up to exactly the SAP total · as "Whole week"',
    target:
      'nothing worked recorded in this period yet: spread by target hours · each row adds up to exactly the SAP total · as "Whole week"',
    days: 'no worked or target hours in this period: spread by days · each row adds up to exactly the SAP total · as "Whole week"'
  },
  tableLabel: 'Hours per week from {file}',
  columns: { project: 'Project', week: 'Week {week}', sap: 'SAP' },
  badges: {
    new: 'new',
    newSub: 'new sub-position',
    activates: 'archived, becomes active',
    spelling: 'yours was {code} - takes the SAP spelling',
    spellingKept: 'SAP writes {code} - stays, it has later hours'
  },
  existingRow: 'already entered, stays',
  sums: {
    onProjects: 'On projects',
    worked: 'Worked',
    rest: 'Rest, stays on cost center'
  },
  over: '{hours} over',
  overTip: 'More hours assigned than worked',
  overWhyKeep:
    '{weeks}: more on projects than worked - because of the hours already entered. Balance it in the Timesheet afterwards, or choose "Replace with SAP" above.',
  overWhySap:
    '{weeks}: more on projects than worked - SAP has more hours than you worked there. Check the worked hours in the Timesheet.',
  noPeriodYet: 'Choose the period above to see how the hours go into the weeks.',
  markBooked: 'Mark as booked in SAP',
  markBookedHint: '- they are in SAP already',
  apply: 'Take over {hours} h',
  applyNothing: 'Nothing to take over',
  applied: '{hours} h taken over from SAP',
  doneBanner: '{hours} h from SAP are in the Timesheet now, as "Whole week" hours.'
}
