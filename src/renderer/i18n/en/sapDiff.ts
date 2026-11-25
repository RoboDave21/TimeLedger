/**
 * English texts of days that keep the value taken from the SAP time statement
 * where SAP credited differently from the time rules: the small "SAP" mark,
 * the reason in one sentence (day panel, tooltips, Check), the quiet line of
 * the month panel and Insights, the list of days and its plain text.
 */
export const sapDiff = {
  mark: 'SAP',
  markLabel: 'SAP credited differently',
  term: 'Credited differently by SAP',
  linkTip: 'Days where SAP credited differently from your time rules. Click to see them.',
  explain:
    'On these days SAP calculated differently from your time rules. For past months the SAP value applies. Click a day to open it - there you can reset it to your rules.',
  rules: 'By your rules',
  taken: 'Taken from the SAP time statement',
  sapShort: 'From the SAP time statement',
  rulesValue: 'By your rules {hours} h',
  sapValue: 'From the SAP time statement {hours} h',
  /** A sentence followed by the difference: "SAP did not cut after 19:00: +0.40 h". */
  withDelta: '{reason}: {delta}',
  reason: {
    frameEndNone: 'SAP did not cut after {time}',
    frameEndLess: 'SAP cut less after {time}',
    frameEndMore: 'SAP cut more after {time}',
    frameStartNone: 'SAP did not cut before {time}',
    frameStartLess: 'SAP cut less before {time}',
    frameStartMore: 'SAP cut more before {time}',
    breakMore: 'SAP deducted a {sap} break, the rules only {rules}',
    breakMoreNone: 'SAP deducted a {sap} break, the rules none',
    breakLess: 'SAP deducted only a {sap} break, the rules {rules}',
    breakLessNone: 'SAP deducted no break, the rules {rules}',
    frameCut: 'SAP cut {sap} h outside the frame time, the rules {rules} h',
    coreTime: 'SAP deducted {hours} h for a core-time violation',
    unknownMore: 'SAP credited {hours} h more - the reason cannot be seen',
    unknownLess: 'SAP credited {hours} h less - the reason cannot be seen'
  },
  /** Short words for the list of days ("What SAP did differently"). */
  short: {
    frameEndNone: 'not cut after {time}',
    frameEndLess: 'cut less after {time}',
    frameEndMore: 'cut more after {time}',
    frameStartNone: 'not cut before {time}',
    frameStartLess: 'cut less before {time}',
    frameStartMore: 'cut more before {time}',
    breakMore: '{sap} break deducted, the rules only {rules}',
    breakMoreNone: '{sap} break deducted, the rules none',
    breakLess: 'only {sap} break deducted, the rules {rules}',
    breakLessNone: 'no break deducted, the rules {rules}',
    frameCut: '{sap} h cut outside the frame time, the rules {rules} h',
    coreTime: 'core-time violation {hours} h',
    unknown: 'reason cannot be seen'
  },
  /** The Check screen: "Reason: SAP did not cut after 19:00 - your rules cut 24 min." */
  check: {
    reason: 'Reason: {reason}',
    reasonCut: 'Reason: {reason} - your rules cut {minutes}',
    reasonCutNothing: 'Reason: {reason} - your rules cut nothing',
    unknown: 'The reason cannot be seen',
    taken: 'SAP value applies, can be reset in the day'
  },
  columns: {
    day: 'Day',
    clocked: 'Clocked',
    what: 'What SAP did differently',
    rules: 'Your rules',
    sap: 'SAP',
    difference: 'Difference'
  },
  total: 'Total',
  openDay: 'Open {day} in the Timesheet',
  copy: 'Copy as text',
  copied: 'List copied',
  copyFailed: 'Could not copy the list',
  text: {
    title: 'Credited differently by SAP {period}',
    line: '{day}: clocked {clocked}; {what}; rules {rules} h, SAP {sap} h, difference {diff} h',
    total: 'Total: {total} h'
  }
}
