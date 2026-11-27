/**
 * English texts of "Check > Flextime and vacation": TimeLedger's flextime
 * and vacation over the years next to SAP's stored monthly balances.
 */
export const balanceHistory = {
  tabs: {
    label: 'What to check',
    statement: 'SAP time statement',
    history: 'Flextime and vacation'
  },
  kinds: {
    label: 'Balance',
    flextime: 'Flextime',
    vacation: 'Vacation'
  },
  empty: {
    title: 'No SAP balances yet',
    text: 'Import SAP time statements under Import › SAP time statements, then you see TimeLedger and SAP here over the years.',
    action: 'To the import'
  },
  gapMore: '{hours} more',
  gapLess: '{hours} less',
  agrees: 'agrees',
  noStatement: 'no time statement',
  from: 'from {month}',
  until: 'to {month}',
  flex: {
    beforeStartTitle: 'Nothing to compare yet',
    beforeStart:
      "SAP's balances lie before the flextime start date ({date}). TimeLedger keeps no flextime balance before it - change the start date in Settings › Flextime to compare them.",
    source: '{range} · SAP balances from {count} time statements',
    sourceOne: '{range} · SAP balances from 1 time statement',
    allAgree: 'Since {month} every month ends in TimeLedger as with SAP.',
    oneCause:
      'Since {month} every month ends in TimeLedger as with SAP - except {cause}: SAP has {gap}.',
    manyCauses:
      'Since {month} almost every month ends in TimeLedger as with SAP - differences arise in {count} months, first {cause}: SAP has {gap}.',
    checkMonth: 'Check {month}',
    checkMonthTip: 'Opens the SAP time statement of {month} in the first tab.',
    openMonth: 'Open {month}',
    openMonthTip:
      'Opens {month} in the Timesheet. Load its time statement in the first tab to compare it day by day.',
    columns: {
      year: 'Year',
      start: 'Start',
      days: 'Days',
      daysSub: 'plus and minus',
      payout: 'Payout',
      reset: 'Reset',
      resetSub: 'to 40 h',
      other: 'Other',
      otherSub: 'corrections',
      end: 'End',
      app: 'TimeLedger',
      sap: 'SAP',
      difference: 'Difference'
    },
    monthsDiffer: '{count} months differ',
    monthDiffersOne: '1 month differs',
    monthsUnclear: '{count} months unclear',
    monthUnclearOne: '1 month unclear',
    unclear: 'unclear',
    nextStart: 'next month starts',
    unclearHint:
      'SAP’s month end and the next month’s start differ, and no payout or correction in TimeLedger explains it. Look at both statements; this month is not compared.',
    payoutNone: 'none',
    payoutNoneTip: 'Month without payout (Settings › Flextime)',
    openMonthRow: 'Open {month} in the Timesheet',
    openCorrection: 'Open in Settings › Flextime',
    expand: 'Show the months of {year}',
    collapse: 'Hide the months of {year}',
    footnote:
      'Always: start + days − payout + corrections = end. "End SAP" is SAP\'s balance after the month\'s payout (where the next time statement starts). A click on a month opens it in the Timesheet, a click on a correction in Settings › Flextime.',
    chart: {
      app: 'Flextime at the month end, TimeLedger',
      sap: 'SAP',
      differs: 'differs from SAP',
      reset: 'to 40 h',
      missing: '{month} missing',
      difference: 'Difference',
      caption: 'Flextime at the month end, TimeLedger and SAP',
      month: 'Month'
    }
  },
  vacation: {
    none: "SAP's stored balances hold no remaining vacation.",
    source: 'Vacation year {range} · ',
    settingsLink: 'Settings › Vacation',
    allAgree: 'Every vacation year ends in TimeLedger as with SAP.',
    oneDiff:
      'Every vacation year ends in TimeLedger as with SAP - except {year}: at the end of {month} SAP has {gap}.',
    manyDiffs:
      'TimeLedger and SAP differ in {count} vacation years, first {year}: at the end of {month} SAP has {gap}.',
    gapMore: '{hours} more remaining vacation',
    gapLess: '{hours} less remaining vacation',
    running: 'running, to {month}',
    columns: {
      year: 'Vacation year',
      carryOver: 'Carry-over',
      entitlement: 'Entitlement',
      corrections: 'Corrections',
      taken: 'Taken',
      rest: 'Rest',
      app: 'TimeLedger',
      sap: 'SAP',
      difference: 'Difference'
    },
    openCorrection: 'Open in Settings › Vacation',
    footnote:
      'Always: carry-over + entitlement + corrections − taken = rest. "Taken" counts vacation up to the end of the month SAP is compared with; planned vacation is in Settings › Vacation.'
  }
}
