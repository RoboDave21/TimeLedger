/**
 * The "Whole month" card of the Timesheet: one row per project with its hours
 * in each week of the month and the month total, which spreads into the
 * weeks' "Whole week" when typed (docs/features/timesheet.md, "Whole month").
 */
export const monthCard = {
  title: 'Whole month',
  projectsOne: '1 project',
  projects: '{count} projects',
  lineLabel: 'Whole month {month}',
  lineLabelShare: 'Whole month {month}, {share} on projects',
  lead: 'Type the month total - it is spread into "Whole week" of the weeks.',
  gridLabel: 'Whole month {month} by project',
  monthCol: 'Whole month',
  monthColLabel: 'Whole month: {tip}',
  monthColTip:
    'The project\'s hours in the whole month. A new total spreads the difference into "Whole week" of the weeks, by the open rest of each week.',
  weekColTip: '{week}, {range}: day hours and Whole week',
  weekBookedTip: '{state} - a new month total leaves this week out.',
  weekHead: '{details}. Opens the week.',
  monthInput: '{name}, whole month, hours',
  weekCell: '{name}, {week}: {hours}',
  restOfMonth: 'Rest of the month',
  restOpenMonth: 'Still free in the weeks for a new month total',
  weekList: 'Weeks {list}',
  weekRange: 'Weeks {first} – {last}',
  and: '{a} and {b}',
  bookedOne: '{weeks} is already booked in SAP - spreads to {open}.',
  bookedMany: '{weeks} are already booked in SAP - spreads to {open}.',
  bookedAll: '{month} is already booked in SAP - a new total asks first.',
  preview: {
    raise: '{hours} by the open rest of the weeks → {parts} · then {rest} rest remain.',
    raiseBeyond:
      '{hours} → {parts}. {over} more than the rest of the month - the weeks then show "over".',
    lower: '{hours} less, only out of Whole week → {parts}. Hours on days stay.',
    tooLow: 'Only {week} are in Whole week - the other {days} are on days. Change them there.',
    needsBookedRaise:
      'All weeks with work are already booked in SAP - Enter asks before it spreads.',
    needsBookedLower:
      'Part of it is in Whole week of weeks already booked in SAP - Enter asks before it changes them.',
    keys: 'Enter spreads, Escape cancels.'
  },
  confirm: {
    raiseTitle: '{month} is already booked in SAP',
    raiseMessage:
      'All weeks with work are booked. If you spread anyway, they show "Changed after booking" and you rebook in SAP.',
    raiseConfirm: 'Spread anyway',
    lowerTitle: 'Change booked weeks?',
    lowerMessage:
      'Whole week of the weeks not booked yet does not hold enough. The rest comes out of booked weeks; they then show "Changed after booking" and you rebook in SAP.',
    lowerConfirm: 'Change anyway'
  },
  doneRaise: '{hours} {name} spread over {count} weeks (Whole week)',
  doneRaiseOne: '{hours} {name} added to {week} (Whole week)',
  doneLower: '{hours} {name} taken back out of {count} weeks (Whole week)',
  doneLowerOne: '{hours} {name} taken back out of {week} (Whole week)',
  undo: 'Undo'
}
