/**
 * The row menu of the Timesheet that week rows and rows of the "Whole month"
 * card share: removing a row (the question, the toast), clearing a row with
 * booked hours (the question) and what the month's
 * entries say ("Change project" for the whole month, nothing left to fill).
 * The other entries' names are in timesheet.row / timesheet.swap.
 */
export const rowMenu = {
  remove: 'Remove row',
  removeTitleWeek: 'Remove the row {name} from {week}?',
  removeTitleMonth: 'Remove the row {name} from {month}?',
  removeMessage: 'Attention: {hours} are entered in this row. Removing it deletes these hours.',
  removeBookedWeek:
    '{booked} of them are already booked in SAP. Afterwards the week shows "Changed after booking" - then rebook in SAP.',
  removeBookedMonth:
    '{booked} of them are already booked in SAP. Afterwards those weeks show "Changed after booking" - then rebook in SAP.',
  removeStays:
    'The days in {month} ({range}) keep their hours - they count there, so the row stays for them.',
  removeConfirm: 'Remove',
  clearTitleWeek: 'Clear the row {name} in {week}?',
  clearTitleMonth: 'Clear the row {name} in {month}?',
  clearMessage: 'Attention: {hours} are entered in this row. Clearing it deletes these hours.',
  clearStays: 'The days in {month} ({range}) keep their hours - they count there.',
  clearConfirm: 'Clear',
  removed: 'Row {name} removed',
  removedHours: 'Row {name} removed · {hours} deleted',
  undo: 'Undo',
  monthMoves: 'Moves {hours} in {weeks}.',
  inMonth: 'already in this month',
  monthBookedMessage:
    '{booked} of {from} in {weeks} are already booked in SAP. After the change those weeks show "Changed after booking" - then rebook in SAP: {from} −{booked}, {to} +{booked}.',
  nothingLeftMonth: 'Nothing left to assign in this month'
}
