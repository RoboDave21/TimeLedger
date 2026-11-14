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
      'Removes the clock times, the absence, manually entered worked hours and the note of this day.',
    keepsProjectHours: 'The project hours ({hours} h) are kept.',
    noProjectHours: 'There are no project hours on this day.'
  },
  times: {
    title: 'Times',
    none: 'No times recorded.',
    add: 'Add interval',
    copyPrevious: 'Copy times from previous working day',
    noEarlierDay: 'No earlier day with times in the last month',
    copied: 'Copied the times of {date}',
    start: 'Interval {n} start',
    end: 'Interval {n} end',
    kind: 'Interval {n} kind',
    note: 'Interval {n} note',
    remove: 'Remove interval {n}',
    openEnd: 'open',
    notePlaceholder: 'Note'
  },
  absence: {
    title: 'Absence',
    partOfDay: 'Only part of the day',
    wholeDayHint: 'Empty = the whole day (the day’s target hours).',
    hoursHint: 'Hours covered by the absence; the rest comes from your times.',
    wholeDay: 'whole day',
    hoursField: '{type}: hours for part of the day (empty = whole day)',
    severalDays: 'Several days...',
    until: 'Until',
    apply: 'Set for these days',
    rangeHint: 'From {date}. Weekends and holidays are skipped; times and project hours stay.',
    rangeBefore: 'Choose {date} or a later day.',
    rangeTooLong: 'At most {days} days at once - choose {date} or earlier.',
    rangeDone: '{type}: {count} days set (weekends and holidays skipped)',
    rangeDoneOne: '{type}: 1 day set (weekends and holidays skipped)',
    rangeNone: 'No working days in this period - nothing set',
    undo: 'Undo'
  },
  result: {
    title: 'Result',
    clocked: 'Clocked time',
    outsideFrame: 'Uncredited (outside frame time)',
    breakDeducted: 'Break deducted',
    credited: 'Credited by the rules',
    overrideLabel: 'The time system credited something else? Enter it here',
    overrideField: 'Worked hours as credited by the time system (empty = rule result)',
    backToRules: 'Back to the rule result',
    doctor: "Doctor's visit (not worked time)",
    afterAbsences: ' (after absences)',
    flextimeChange: 'Flextime balance change',
    assigned: 'Assigned to projects'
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
    manual: 'entered manually {hours} h (rules: {rules} h)'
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
    settled: 'Settled by the hours entered below - not counted as uncredited time',
    uncreditedMark: '{hours} h outside the frame time not credited',
    coreGap: 'Core time not covered: {pieces}'
  }
}
