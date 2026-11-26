/**
 * English texts of the SAP bookings import with many files (old years: one
 * file per calendar week): the choices for all files, one row per period,
 * document numbers, the "no worked hours yet" sentence.
 */
export const sapBookingsMany = {
  summary: '{files} files · {periods} periods · {hours} h',
  summaryOne: '1 file · {hours} h',
  choicesLabel: 'For all files',
  unknownCount: '{count} receivers TimeLedger does not know yet - {hours} h',
  unknownCountOne: '1 receiver TimeLedger does not know yet - {hours} h',
  unknownNone: 'TimeLedger knows every receiver.',
  unknownChoiceLabel: 'What happens with all receivers TimeLedger does not know',
  unknownAll: { create: 'Create with number only', skip: 'Skip all' },
  unknownCreateHint:
    'New projects get only their receiver as long as no name is given - you can name them later in Projects.',
  unknownMixed: 'chosen one by one in some periods',
  existingCount: 'In {count} periods there are already {hours} h on projects.',
  existingCountOne: 'In 1 period there are already {hours} h on projects.',
  existingNone: 'No hours on projects in these periods yet.',
  modeLabel: 'Hours already entered, in all periods',
  tableLabel: 'Periods of the SAP files',
  columns: {
    period: 'Period',
    document: 'Document',
    lines: 'Lines',
    hours: 'SAP hours',
    projects: 'Projects',
    worked: 'Worked',
    state: 'State'
  },
  periodWeek: 'Week {week} {year}',
  noPeriod: 'No period',
  projects: '{fresh} new · {known} known',
  projectsKnown: '{known} known',
  state: {
    ok: 'ok',
    noWorked: 'no worked hours yet',
    noPeriod: 'choose a period',
    overlaps: 'overlaps',
    nothing: 'nothing to enter',
    skipped: 'already imported'
  },
  earlierReplaced: 'already imported',
  twoFiles: '{count} files add up',
  expand: 'Show the details of {period}',
  collapse: 'Hide the details of {period}',
  noWorked:
    'No working times yet - import the SAP time statements first, otherwise the hours are spread by the target hours.',
  noWorkedCount:
    '{count} periods have no working times yet - import the SAP time statements first, otherwise their hours are spread by the target hours.',
  overList: 'More on projects than worked (takes over anyway): {periods}',
  overItem: '{period} {hours} h',
  nameSaid:
    'The file name says week {week}, the booking texts say another week - the booking texts win.',
  documents: 'Document {numbers}',
  sources: 'Files: {files}',
  removeOne: 'Remove the file from this import',
  removeMany: 'Remove the {count} files from this import: {files}',
  removeColumn: 'Remove'
}
