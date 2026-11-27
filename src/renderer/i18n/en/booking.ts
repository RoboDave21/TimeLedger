/** English texts of the SAP Booking screen. */
export const booking = {
  period: {
    label: 'Period',
    kinds: { month: 'Month', week: 'Week', day: 'Day', custom: 'Custom range' },
    previous: 'Previous period',
    next: 'Next period',
    from: 'From',
    to: 'To'
  },
  status: {
    none: 'Not booked',
    partial: 'Partly booked',
    booked: 'Booked',
    changed: 'Changed after booking'
  },
  figures: {
    label: 'Figures of this period',
    worked: 'Worked',
    onProjects: 'On projects',
    rest: 'Rest, stays on cost center',
    alreadyBooked: 'Already booked',
    toBookNow: 'To book now',
    inTable: 'In the table',
    inTableSub: 'booked hours included'
  },
  onlyUnbooked: 'Only hours not booked yet',
  onlyUnbookedNoEffect: 'Nothing in this period is booked yet, so this makes no difference.',
  table: {
    label: 'Booking table for {period}',
    changeFormat: 'Change format',
    formatHint: 'The columns and their order are exactly what "Copy for SAP" copies.',
    copyColumn: 'Copy the column "{column}"',
    columnCopied: 'Copied {count} values of "{column}"',
    columnCopiedOne: 'Copied 1 value of "{column}"',
    total: 'Total',
    missing: 'missing',
    showDays: 'Show the days behind {name}',
    hideDays: 'Hide the days behind {name}',
    wholeWeek: 'Whole week {week}',
    wholeWeekTip: 'Hours for the whole week, counted on its first day ({date})',
    openDay: 'Open {date} in the Timesheet'
  },
  text: {
    label: 'Text for this booking',
    reset: 'Use the template',
    hintTemplate:
      'From the template in the settings. Cost-center items get " - <project name>" appended.',
    hintOverride:
      'Used as it is for every line of this export only; the project name is not appended. Not saved.'
  },
  postingDate: {
    label: 'Posting date',
    tip: 'Last day of the period',
    copy: 'Copy the posting date',
    copied: 'Posting date {date} copied'
  },
  actions: {
    copyForSap: 'Copy for SAP',
    copied: 'Copied {count} lines for SAP',
    copiedOne: 'Copied 1 line for SAP',
    copyFailed: 'Could not copy to the clipboard. Please try again.',
    markBooked: 'Mark as booked',
    nothingToMark: 'Nothing left to book in this period',
    markTitle: 'Mark {period} as booked?',
    markMessage: '{lines} with {hours} h are recorded as entered in SAP.',
    markOnlyUnbooked: 'Only the hours not booked yet are recorded.',
    markNoReceiverOne:
      '1 line has no receiver ({names}), so SAP cannot book it. It is marked as booked anyway.',
    markNoReceiver:
      '{count} lines have no receiver ({names}), so SAP cannot book them. They are marked as booked anyway.',
    markOverWarning:
      'More hours are assigned than worked in {weeks}. Such hours must not be booked - check this first.',
    marked: '{period} marked as booked',
    undo: 'Undo'
  },
  count: {
    lines: '{count} lines',
    linesOne: '1 line'
  },
  empty: {
    noHoursTitle: 'No hours on projects in this period',
    noHoursText: 'Assign hours to projects in the Timesheet, then book them here.',
    allBookedTitle: 'Everything in this period is booked',
    allBookedText:
      'All hours on projects are marked as booked. Turn off "Only hours not booked yet" to see the whole table again.',
    unknownOnlyTitle: 'Nothing here can be booked',
    unknownOnlyText:
      'The hours left in this period are on projects that are no longer in your project list (see above). Move them to a project in the Timesheet.',
    openTimesheet: 'Open Timesheet'
  },
  attention: {
    label: 'Things that need attention',
    missingReceiverTitle: 'Project without a receiver',
    missingReceiverText:
      '"{name}" has no receiver (PSP element or cost center), so SAP cannot book its {hours} h.',
    editProject: 'Edit project',
    unknownTitle: 'Hours on a project that no longer exists',
    unknownText:
      'These hours are on a project or sub-position that is not in your project list any more. They are left out of the table, because SAP has no receiver for them: move them to a project in the Timesheet.',
    unknownProject: '{hours} h on a deleted project',
    unknownSub: '{hours} h on a deleted sub-position of "{name}"',
    overTitle: 'More hours assigned than worked',
    overText:
      'More hours are on projects than were worked. Such hours must not be booked: correct them in the Timesheet.',
    overBadge: '{hours} over',
    showInTimesheet: 'Show in Timesheet',
    diffTitle: 'Changed after booking',
    diffText:
      'These hours were booked in SAP and later reduced or removed here. SAP still has the booked values: they need a manual correction in SAP.',
    diffProject: 'Project',
    diffDate: 'Date',
    diffBooked: 'Booked',
    diffNow: 'Now',
    diffDifference: 'Difference',
    acceptCurrent: 'Accept the current values',
    acceptHint:
      'After correcting SAP: records a correcting entry, so TimeLedger and SAP agree again.',
    accepted: 'Current values accepted for {period}'
  },
  notes: {
    stillOpen: 'This period reaches into today or the future - hours may still change.',
    cutCountedHere:
      '{week} has {hours} h for the whole week. They are counted on {date} and are in this table.',
    cutElsewhere:
      '{week} has {hours} h for the whole week. They are counted on {date}, so they are booked with the period that contains that day, not here.'
  },
  documentNo: {
    label: 'Document number',
    hint: 'From SAP, to look this booking up there later.',
    short: 'Document {number}',
    add: 'Add document number',
    copy: 'Copy document number',
    edit: 'Edit document number',
    copied: 'Copied document number {number}'
  },
  history: {
    title: 'History',
    empty: 'No bookings marked yet.',
    markedAt: 'Marked {date}, {time}',
    correction: 'Correction',
    showLines: 'Show the lines of {period}',
    hideLines: 'Hide the lines of {period}',
    copyAgain: 'Copy again',
    takeBack: 'Take back this booking',
    takeBackTitle: 'Take back the booking {period}?',
    takeBackText: 'The hours of this booking count as not booked again. SAP itself is not changed.',
    takeBackCorrectionsOne: 'The correcting entry made for it later is taken back too.',
    takeBackCorrections: 'The {count} correcting entries made for it later are taken back too.',
    takenBack: 'Booking {period} taken back',
    stillBookedOne: '1 other booking for {period} stays ({hours} h booked).',
    stillBooked: '{count} other bookings for {period} stay ({hours} h booked).',
    takeBackAll: 'Take back all {count} bookings for {period}',
    takenBackAll: '{count} bookings for {period} taken back',
    more: 'Booking actions'
  }
}
