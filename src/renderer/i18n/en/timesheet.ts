/** English texts of the Timesheet screen: the month, the week lines and the week grid. */
export const timesheet = {
  noProjectsTitle: 'Add projects to assign your hours',
  noProjectsText:
    'The timesheet shows your times already. To assign the hours, create projects or import them from your old workbook.',
  weekends: 'Weekends',
  weekendsTip: 'Show Saturday and Sunday columns even without data',
  backTo: {
    booking: 'Back to Booking',
    sapCheck: 'Back to the SAP check',
    insights: 'Back to Insights'
  },
  year: {
    label: 'Month',
    previous: 'Previous year',
    next: 'Next year',
    monthEmpty: '{month}: no hours recorded',
    monthFigures: '{month}: {worked} h worked, {booked} h booked',
    monthFiguresShare: '{month}: {worked} h worked, {share} on projects, {booked} h booked',
    currentMonth: '{text} (current month)'
  },
  month: {
    weeks: 'Weeks {first} – {last}',
    expandAll: 'Expand all',
    collapseAll: 'Collapse all',
    byProject: '{month} by project',
    showPanel: 'Show {month} by project',
    hidePanel: 'Hide this panel',
    subtitle: '{range}: the period you book in SAP',
    noProjectHours: 'No hours on projects in this month yet.',
    assignedTooMuch: 'Assigned too much',
    shareLabel: 'Share on projects {share}',
    bookedOf: '{booked} h of {assigned} h booked',
    bookMonth: 'Book {month}',
    nothingToBook: 'Nothing to book - no hours on projects in this month',
    targetTip:
      'Scheduled hours. Vacation, flextime off, sick leave, doctor’s visits and public holidays are already deducted.',
    payout: 'Payout at month end',
    payoutTip:
      'Your setting takes {hours} h off the flextime account at the end of every month (Settings > Flextime). If nothing was paid out this month, mark it here.',
    payoutSkippedTip: 'Marked as not paid out: nothing is taken off at the end of this month.',
    payoutSkip: 'Not paid out this month',
    payoutUnskip: 'Paid out after all'
  },
  figures: {
    target: 'Target',
    worked: 'Worked',
    absence: 'Absence',
    overtime: 'Overtime',
    onProjects: 'On projects',
    shareOnProjects: 'Share on projects',
    restCostCenter: 'Rest, cost center',
    restStays: 'Rest, stays on cost center',
    wholeWeek: 'Whole week',
    total: 'Total',
    onProjectsAfter: 'on projects',
    plus: 'plus',
    minus: 'minus',
    overtimeNamed: 'Overtime: {tip}',
    overtimeTip: 'Worked {worked} h, target {target} h',
    overtimeTipAbsences: 'Worked {worked} h, target {target} h (absences {absences} h deducted)'
  },
  week: {
    collapse: '{week}, collapse',
    lineLabel: '{week}, {range}',
    lineLabelShare: '{week}, {range}, {share} on projects',
    thisWeek: 'this week',
    noTimes: 'no times yet',
    offDays: '{count} days',
    offDaysOne: '1 day',
    vacationDays: '{count} days vacation',
    vacationDaysOne: '1 day vacation',
    gridLabel: '{week} hours',
    wholeWeekTip: 'Hours for the week without a specific day',
    wholeWeekPartTip: 'Hours for {range} without a specific day',
    wholeWeekLabel: 'Whole week: {tip}',
    totalPartTip: "Sum of {range} - the other month's days count in their own month",
    restOfWeek: 'Rest of the week',
    restOpenWeek: 'Whole week: rest still open',
    actions: 'Week actions',
    actionsLabel: '{week} actions',
    clearAll: 'Clear all allocations of this week',
    clearTitle: 'Clear all project hours of {week} ({range})?',
    clearMessage:
      'The hours assigned to projects in this week - on single days and for the week as a whole - are removed. Clock times and absences stay. You can undo this with Ctrl+Z.',
    clearMessageOther:
      'The hours assigned to projects in this week - on single days and for the week as a whole - are removed. Hours on days in {month} stay - they count there. Clock times and absences stay. You can undo this with Ctrl+Z.',
    clearConfirm: 'Clear allocations',
    book: 'Book this week'
  },
  booking: {
    changed: 'Changed after booking - book again',
    changedShort: 'Changed after booking',
    booked: 'Booked',
    bookedLong: 'Booked in SAP',
    partial: 'Partly booked',
    changedWord: 'Changed',
    openMore: '· {hours} h not yet',
    changedMore: '· rebook in SAP',
    speak: '· anything you change, you rebook in SAP',
    tipBooked: '{hours} h booked in SAP',
    tipPartial: '{booked} h booked, {open} h not yet',
    tipChanged: 'Changed after booking - rebook in SAP',
    tipChangedLine: '{day} {name}: booked {booked} h → now {now} h',
    tipOpenLine: '{day} {name}: {hours} h',
    tipMore: '… and {count} more',
    cellOpen: 'Not booked in SAP yet',
    edited: 'Booked hours changed: {name}, {day} – {from} → {to} h',
    undo: 'Undo',
    changedWeeks: 'changed after booking - book again',
    openWeek: 'Open {week}'
  },
  over: {
    badge: '{hours} over',
    tip: 'More hours assigned than worked'
  },
  swap: {
    menu: 'Change project...',
    nameLabel: 'Change the project of this row: {name}',
    tip: 'Change project',
    title: 'Change project',
    subtitle: 'the hours stay as they are',
    inWeek: 'already in this week',
    moves: 'Moves {hours}: {what} in {week}.',
    and: '{a} and {b}',
    wholeWeek: 'Whole week',
    merge: 'Adds the hours to {to}: {moved} + {existing} = {sum}.',
    rowGoes: 'The row {from} goes.',
    notes: 'Notes go with them.',
    stays: 'The days in {month} ({range}) stay with {from} - they count there.',
    empty: 'This row has no hours here yet - it just gets the new project.',
    bookedTitle: 'Change hours already booked?',
    bookedMessage:
      '{booked} of {from} in {week} are already booked in SAP. After the change the week shows "Changed after booking" - then rebook in SAP: {from} −{booked}, {to} +{booked}.',
    bookedConfirm: 'Change anyway',
    done: '{from} → {to} · {hours} moved',
    undo: 'Undo'
  },
  row: {
    actions: 'Row actions',
    actionsLabel: '{name} actions',
    fillEveryDay: 'Fill the rest of every day',
    fillAsWeek: 'Fill the rest as week hours',
    clearRow: 'Clear row',
    dayCell: '{name}, {day}, hours',
    weekCell: '{name}, whole week, hours',
    total: '{name}, total of the week',
    subUnnamed: 'Sub-position without a name yet'
  },
  cell: {
    fillRest: 'Fill the rest',
    note: 'Note...',
    editNote: 'Edit note...',
    rest: 'Rest {hours}',
    restWord: 'Rest',
    withNote: '{label}, note: {note}',
    booked: 'Booked {hours} h',
    bookedChanged: 'Booked {booked} h, now {now} h',
    bookedDocument: 'Document {number}',
    nothingLeftDay: 'Nothing left to assign on this day',
    nothingLeftWeek: 'Nothing left to assign in this week',
    coveredByWeek: 'Already covered by Whole week',
    weekFull: 'Nothing to fill - this week is already fully assigned',
    notePlaceholder: 'Note for these hours'
  },
  dayHead: {
    label: '{day}. {details}. Open day details',
    otherMonth: 'Belongs to {month} - counts there'
  },
  dayMenu: {
    clearAbsence: 'Clear absence',
    openDetails: 'Open details'
  }
}
