/**
 * English texts about one day: the day panel (times, absence, result, note)
 * and the sentences the timesheet logic builds (day tooltip, time rules,
 * interval problems).
 */
export const day = {
  panel: {
    previous: 'Previous day',
    next: 'Next day',
    clearDay: 'Clear day',
    clearTitle: 'Clear {date}?',
    clearMessage:
      'Removes the clock times, the absence, a taken-over worked value and the note of this day.',
    keepsProjectHours: 'The project hours ({hours} h) are kept.',
    noProjectHours: 'There are no project hours on this day.'
  },
  times: {
    title: 'Times',
    none: 'No times recorded.',
    add: 'Add interval',
    start: 'Interval {n} start',
    end: 'Interval {n} end',
    kind: 'Interval {n} kind',
    note: 'Interval {n} note',
    remove: 'Remove interval {n}',
    openEnd: 'open',
    notePlaceholder: 'Note'
  },
  kind: {
    title: 'What was this day?',
    worked: 'Worked',
    more: 'More',
    moreTraining: 'Training, whole day'
  },
  absence: {
    wholeDayVacation: 'Whole day vacation · {hours} h from the vacation account',
    wholeDayFlextime: 'Whole day flextime off · {hours} h from the flextime account',
    wholeDaySick: 'Whole day sick',
    wholeDayShortTime: 'Whole day short-time work · {hours} h from the flextime account',
    wholeDayTraining: 'Whole day training · {hours} h count as worked',
    shortTimeMeaning:
      'Counts like flextime off: the target stays, the flextime balance drops by the day’s target.',
    trainingMeaning:
      'The target counts as worked. The hours stay on the cost center until you assign them to a project.',
    wholeDayOther: 'Whole day {type}',
    wholeDayNoTarget: 'Whole day {type} · there is no target on this day',
    missing: '{hours} h are missing on the target.',
    missingFlextime: 'Without an entry they come off the flextime account.',
    asVacation: 'Enter as vacation',
    asSick: 'Enter as sick',
    partialField: '{type}: hours for part of the day',
    partialRemove: 'Remove {type}',
    conflictBoth: 'Times ({times}) and {hours} h on projects are entered on this day.',
    conflictTimes: 'Times ({times}) are entered on this day.',
    conflictProjects: '{hours} h on projects are entered on this day.',
    conflictTaken: '{hours} h worked are taken over on this day.',
    noWorkVacation: 'A whole day of vacation has no working time.',
    noWorkSick: 'A whole sick day has no working time.',
    noWorkFlextime: 'A whole day of flextime off has no working time.',
    noWorkOther: 'A whole day of {type} has no working time.',
    noWorkShortTime: 'A whole day of short-time work has no working time.',
    noWorkTraining: 'A whole day of training counts its target as worked.',
    switchBoth: 'Whole day {type}: the times {times} and {hours} h on projects will be deleted.',
    switchTimes: 'Whole day {type}: the times {times} will be deleted.',
    switchProjects: 'Whole day {type}: {hours} h on projects will be deleted.',
    switchTaken: 'Whole day {type}: the {hours} h worked that were taken over will be deleted.',
    switchPart: 'Only part of the day? Choose {type} as the kind of a time line.',
    switchLabel: 'Whole day {type}?',
    deleteTimes: 'Delete times',
    deleteProjects: 'Delete project hours',
    deleteTaken: 'Delete hours taken over',
    oldConflictEffect: 'The worked hours count as overtime on top of it.',
    removeBoth: 'Delete times and project hours',
    removeTimes: 'Delete times',
    removeProjects: 'Delete project hours',
    removeTaken: 'Delete hours taken over',
    rangeFrom: 'from {date}',
    rangeUntil: 'until',
    rangeUntilLabel: 'Last day of the absence',
    rangeSameDay: 'For several days, choose a later day.',
    rangeDays: '{count} working days',
    rangeDaysOne: '1 working day',
    rangeHoursVacation: '{hours} h from the vacation account',
    rangeHoursFlextime: '{hours} h from the flextime account',
    rangeHoursTraining: '{hours} h count as worked',
    rangeHours: '{hours} h',
    rangeRemaining: 'then {hours} h left',
    rangeRemainingYear: 'then {hours} h left in {year}',
    rangeReplaced: '{count} of them already have another absence - it is replaced',
    rangeReplacedOne: '1 of them already has another absence - it is replaced',
    rangeSkipped: 'Skipped, times are entered there: {days}',
    rangeNone: 'No working day to set in this period.',
    applyVacation: 'Enter vacation',
    applySick: 'Enter sick days',
    applyFlextime: 'Enter flextime off',
    applyShortTime: 'Enter short-time work',
    applyTraining: 'Enter training days',
    applyOther: 'Enter {type}',
    rangeBefore: 'Choose {date} or a later day.',
    rangeTooLong: 'At most {days} days at once - choose {date} or earlier.',
    rangeDone: '{type}: {count} days entered',
    rangeDoneOne: '{type}: 1 day entered',
    rangeDoneSkipped: '{count} days skipped, times are entered there: {days}',
    rangeDoneSkippedOne: '1 day skipped, times are entered there: {days}',
    undo: 'Undo'
  },
  result: {
    title: 'Result',
    clocked: 'Clocked',
    outsideFrame: 'Outside frame time',
    break: 'Break',
    doctor: "Doctor's visit",
    trainingDay: 'Training, whole day',
    credited: 'Credited by the rules',
    creditedSub: 'credited by the rules',
    taken: {
      sapStatement: 'Taken from the SAP time statement',
      legacyExcel: 'Taken from the old Excel workbook',
      unknown: 'Taken-over value'
    },
    resetOverride: 'reset',
    resetOverrideLabel: 'Reset to the rule result ({hours} h)',
    afterAbsence: 'after {hours} h absence',
    flextimeChange: 'Flextime balance change',
    assigned: 'Assigned to projects',
    coveredByWeek: 'Covered by Whole week'
  },
  note: {
    title: 'Note',
    placeholder: 'Comment for this day',
    label: 'Note for this day'
  },
  texts: {
    homeOffice: '{times} (home office)',
    doctor: "Doctor's visit {hours} h",
    workedTarget: 'Worked {worked} h, target {target} h',
    overtime: 'Overtime {hours} h',
    clocked: 'clocked {duration}',
    outsideFrame: 'outside frame time {duration}',
    breakDeducted: 'break deducted {duration}',
    credited: 'credited {hours} h',
    taken: {
      sapStatement: 'taken from the SAP time statement {hours} h (rules: {rules} h)',
      legacyExcel: 'taken from the old Excel workbook {hours} h (rules: {rules} h)',
      unknown: 'taken over {hours} h (rules: {rules} h)'
    }
  },
  problems: {
    openInterval: 'A time interval has no end time',
    invalidInterval: 'A time interval ends before it starts',
    overlap: 'Time intervals overlap',
    noEnd: 'No end time yet',
    endsBefore: 'Ends before it starts',
    overlaps: 'Overlaps {from}-{to}'
  },
  rules: {
    noBreakRule: 'No break rule on {weekday}s',
    tooShort: 'Break of {taken} was too short - {deducted} deducted (minimum {minimum})',
    onlyOver: '{text} (only the time over {after})',
    noBreakBetween: 'No break between {from} and {to} - {deducted} deducted automatically',
    noBreakClocked: 'No break clocked - {deducted} deducted automatically',
    breakTaken: 'Break of {taken} - nothing deducted',
    underLimit: 'Under {after} - no break deducted',
    before: 'Uncredited time: {minutes} before {time}',
    after: 'Uncredited time: {minutes} after {time}',
    settled: {
      sapStatement:
        'Settled: the value was taken from the SAP time statement - not counted as uncredited time',
      legacyExcel:
        'Settled: the value was taken from the old Excel workbook - not counted as uncredited time',
      unknown: 'Settled: the value was taken over - not counted as uncredited time'
    },
    uncreditedMark: '{hours} h outside the frame time not credited',
    coreGap: 'Core time not covered: {pieces}'
  }
}
