/**
 * English texts of "Uncredited time": work clocked outside the frame time
 * that the time system did not credit (not the break deduction). The quiet
 * line in the Timesheet month panel and Insights, the list of days and the
 * plain text copied for an e-mail to HR.
 */
export const uncredited = {
  term: 'Uncredited time',
  linkTip: 'Worked outside the frame time {frame}, not credited. Click to see the days.',
  explain:
    'Worked outside the frame time {frame} and not credited by the time system, one line per day. The automatic break deduction is not part of this.',
  settledHint:
    'Days with a taken-over value (from the SAP time statement or the old Excel workbook) count as settled and are not listed.',
  creditHint:
    'Minutes you credit here (or in the day) no longer count as uncredited; the copied text leaves them out.',
  frameStartOnly: 'from {time}',
  frameEndOnly: 'until {time}',
  columns: {
    day: 'Day',
    clocked: 'Clocked',
    cut: 'Uncredited',
    duration: 'Duration'
  },
  totalBoth: '{minutes} ({hours} h)',
  total: 'Total',
  openDay: 'Open {day} in the Timesheet',
  copy: 'Copy as text',
  copied: 'List copied - you can paste it into an e-mail',
  copyFailed: 'Could not copy the list',
  text: {
    title: 'Uncredited time {period} (worked outside the frame time {frame}, not credited)',
    line: '{day}: clocked {clocked}; uncredited {pieces} = {minutes}',
    total: 'Total: {total}'
  }
}
