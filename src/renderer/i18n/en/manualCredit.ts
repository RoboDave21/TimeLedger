/**
 * English texts of time credited by hand ("Credited by you"): minutes a time
 * rule took (before the frame start, after the frame end, the break) that the
 * owner credits anyway - the links on the day panel's rule notes, the
 * "Other value…" popover, the result line, the pencil mark, the month panel's
 * line and its list of days, the "Credit" of the uncredited-time list.
 */
export const manualCredit = {
  term: 'Credited by you',
  markLabel: 'Credited by you',
  creditAnyway: 'Credit anyway',
  creditAnywayTip: 'These {minutes} are credited on this day. You can take them back any time.',
  otherValue: 'Other value…',
  takeBack: 'take back',
  takeBackLabel: 'Take back the time credited by you ({minutes})',
  /** The result table: the line under the rule deductions. */
  resultLine: 'Credited by you',
  workedSub: 'credited by you · by your rules {hours} h',
  /** The rule notes once (part of) the time is credited. */
  note: {
    beforeAll: '{minutes} before {time} - credited by you',
    beforePart: '{credited} of {minutes} before {time} - credited by you',
    afterAll: '{minutes} after {time} - credited by you',
    afterPart: '{credited} of {minutes} after {time} - credited by you',
    breakAll: 'Break deduction of {deducted} credited by you - nothing deducted',
    breakPart: '{credited} of the {deducted} break deduction credited by you'
  },
  /** "Other value…": a small popover with the minutes. */
  popover: {
    title: 'Credit only part',
    label: 'Credit (min)',
    of: 'of {minutes}',
    hint: '0 to {max} min. 0 takes the credit back.',
    apply: 'Credit'
  },
  /** Day head pencil mark and day tooltip. */
  markLine: 'Credited by you: + {minutes}',
  explain: 'credited by you + {minutes}',
  sapHint: 'A SAP time statement for this day replaces your value.',
  /** Month panel line and its list of days. */
  linkTip: 'Days where you credited time the rules did not count. Click to see them.',
  dialogExplain:
    'On these days you credited minutes your time rules took away. A SAP time statement for such a day replaces your value. Click a day to open it.',
  columns: { day: 'Day', what: 'Credited', hours: 'Hours' },
  rule: {
    frameStart: '{minutes} before {time}',
    frameEnd: '{minutes} after {time}',
    break: '{minutes} break'
  },
  total: 'Total',
  /** The "Uncredited time" list. */
  listCredit: 'Credit',
  listCreditLabel: 'Credit the uncredited time of {day}',
  listCredited: 'credited {minutes}',
  done: {
    credited: '{minutes} credited on {day}',
    takenBack: 'Credit taken back on {day}'
  }
}
