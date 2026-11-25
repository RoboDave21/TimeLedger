/**
 * English texts of the SAP time statement check (Import screen, third tab):
 * compares SAP's monthly statement ("Zeitnachweisliste") with TimeLedger.
 */
export const sapCheck = {
  title: 'Check your SAP time statement',
  intro:
    'At the end of the month SAP sends a time statement (a text file, "Zeitnachweisliste"). TimeLedger compares it day by day with your data: where SAP credited more or less, which clock times differ, and the balances. Nothing changes unless you click a fix.',
  privacy:
    'Only the evaluation periods, clock times and figures are read. Name and personnel number are ignored, and nothing from the statement is saved unless you take it over.',
  choose: 'Choose text file...',
  loadExample: 'Load example',
  exampleHint: 'Browser preview: a fictitious statement of last month.',
  reading: 'Reading the statement...',
  pasteInstead: 'Paste the text instead',
  hidePaste: 'Hide text field',
  pasteLabel: 'Text of the SAP time statement',
  pastePlaceholder:
    'Paste the whole statement here, including the page header with "Auswertungszeitraum".',
  check: 'Check',
  errors: {
    unreadableFile: 'This file could not be read.',
    other: 'Reading the statement failed: {error}'
  },
  sourceFile: '{file}',
  sourcePasted: 'Pasted text',
  periodsCount: '{count} periods',
  periodsOne: '1 period',
  chooseOther: 'Check another statement',
  close: 'Close',
  nothingTitle: 'No time statement recognised',
  nothingText:
    'The text has no evaluation period ("Auswertungszeitraum") with days. Choose or copy the whole statement as SAP sends it, including the page header.',
  period: {
    checked: '{count} days checked',
    checkedOne: '1 day checked',
    agree: '{count} agree',
    differences: '{count} differences',
    differenceOne: '1 difference',
    fixed: '{count} fixed',
    kindOnlyOfficeHome: '{count} only office / home office',
    kindOnly: '{count} only the kind of an interval',
    allAgree: '{count} days checked, everything agrees with TimeLedger.',
    noAppData: 'TimeLedger has no data for this period, so it was not checked.',
    before: '{count} days before your first entry in TimeLedger were not checked ({range}).',
    beforeOne: '1 day before your first entry in TimeLedger was not checked ({range}).',
    notListed:
      '{count} days with data in TimeLedger lie outside the days the statement lists and were not checked ({range}).',
    notListedOne:
      '1 day with data in TimeLedger lies outside the days the statement lists and was not checked ({range}).',
    takeAllTimes: 'Take all times from SAP ({count} days)',
    takeAllAbsences: 'Take all absences from SAP ({count} days)'
  },
  columns: {
    day: 'Day',
    what: 'What differs',
    app: 'TimeLedger',
    sap: 'SAP',
    difference: 'Difference',
    action: 'Fix'
  },
  figure: {
    credited: 'Credited time',
    flextime: 'Flextime change'
  },
  kindOnly: {
    titleOfficeHome:
      '{count} days differ only in office / home office. Times and credited time agree.',
    titleOfficeHomeOne:
      '1 day differs only in office / home office. Times and credited time agree.',
    title:
      '{count} days differ only in the kind of an interval (such as a doctor’s visit). Times and credited time agree.',
    titleOne:
      '1 day differs only in the kind of an interval (such as a doctor’s visit). Times and credited time agree.',
    take: 'Take kinds from SAP',
    takeTip:
      'Changes only the kind (office, home office, business trip, doctor’s visit) of these intervals to what SAP shows. Times, notes and project hours stay. You can undo it.',
    show: 'Show days',
    hide: 'Hide days',
    item: '{range}: {sap} in SAP instead of {app}'
  },
  agreesNow: 'Agrees now',
  openDay: 'Open {day} in the Timesheet',
  fix: {
    takeTimes: 'Take times from SAP',
    takeValue: 'Take SAP value',
    takeAbsence: 'Take absence from SAP',
    takeTransfer: 'Take as flextime correction'
  },
  fixTip: {
    takeTimes:
      'Replaces the clock times of this day with the ones from SAP. Project hours stay. You can undo it.',
    takeValue:
      'TimeLedger then credits {hours} h worked on this day, as SAP does (shown in the day as "Taken from the SAP time statement"). Project hours stay; if they are more than that, the day shows as over-assigned. You can undo it.',
    takeAbsence:
      'Enters this day as {kind} for the whole day, as SAP shows it. Project hours and the note stay. You can undo it.'
  },
  done: {
    takeTimes: 'Times of {day} taken from SAP',
    takeAllTimes: 'Times of {count} days taken from SAP',
    takeValue: '{day}: SAP value taken over',
    takeKinds: 'Kinds of {count} days taken from SAP',
    takeKindsOne: '{day}: kinds taken from SAP',
    takeAbsence: '{day}: {kind} taken from SAP',
    takeAllAbsences: 'Absences of {count} days taken from SAP',
    takeTransfer: 'Flextime correction of {hours} h added on {day}',
    cancelPayout: '{month}: no payout this month',
    removeCorrection: 'Flextime correction of {day} deleted',
    takeStartValue: 'Flextime now starts on {day} with {hours} h',
    adjustCarryOver: 'Carry-over into the vacation year {year} is now {hours} h'
  },
  noFix: {
    absenceConflict: 'TimeLedger has a whole-day absence here. Open the day to decide.',
    noStampings: 'SAP shows no clock times for this day. Open the day and enter what it was.',
    negative:
      'SAP credits less than the absence entered in TimeLedger covers. Open the day and check the absence.',
    dayKind: 'Open the day and enter what it was.',
    target: 'The target hours differ. Check the target hours in Settings > Time rules.',
    coreTime: 'This is SAP deducting the core-time violation. TimeLedger does not deduct it.',
    openDay: 'Open the day to check it.'
  },
  diffs: {
    extraInSap: 'SAP has another interval {range}',
    extraInSapKind: 'SAP has another interval {range} ({kind})',
    extraInApp: 'TimeLedger has an interval {range} that SAP does not have',
    times: 'Interval {app} is {sap} in SAP',
    intervalKind: '{range} is {sap} in SAP, {app} in TimeLedger',
    missingTimes: 'The clock times are missing in TimeLedger ({ranges})',
    notInSap: 'SAP has no clock times for this day (TimeLedger: {ranges})',
    emptyInApp: 'Nothing is entered in TimeLedger for this day',
    dayKind: 'SAP: {sap}, TimeLedger: {app}',
    creditedLess: 'SAP credited {hours} h less',
    creditedMore: 'SAP credited {hours} h more',
    flextimeLower: 'The flextime change is {hours} h lower in SAP',
    flextimeHigher: 'The flextime change is {hours} h higher in SAP',
    transferNote: '(not counting the transfer of {hours} h on this day)',
    target: 'Target: {sap} h in SAP, {app} h in TimeLedger',
    coreTime: 'SAP deducted {hours} h for a core-time violation',
    coreViolation: 'SAP lists a core-time violation of {hours} h on this day',
    frameCut: 'Outside the frame time SAP cuts {sap} h, TimeLedger {app} h'
  },
  kinds: {
    work: 'working day',
    vacation: 'vacation',
    sick: 'sick',
    flextime: 'flextime off',
    holiday: 'public holiday',
    other: 'other absence',
    shortTime: 'short-time work',
    training: 'training (whole day)',
    none: 'nothing entered'
  },
  balances: {
    title: 'Balances',
    label: 'Balance',
    flexStart: 'Flextime balance before the period',
    flexEnd: 'Flextime balance at the end',
    vacation: 'Remaining vacation at the end',
    frameCut: 'Uncredited time (outside the frame time)',
    frameCutTip:
      'Work clocked before the start or after the end of the frame time, which is not credited, over the checked days. SAP: “Ist.o.pRZ” minus the credited time without the doctor’s visit. Days with a taken-over value are left out.',
    vacationTip:
      'TimeLedger: entitlement + carry-over + vacation corrections - vacation hours of the vacation year up to the end of the period.',
    notInFile: 'not in the file',
    notTracked: 'before your flextime start',
    agrees: 'agrees',
    takeStart: 'Take as start value',
    takeStartTip:
      'Sets the flextime start date to the first day of this period and the start balance to SAP’s balance before the period.',
    confirmTitle: 'Take SAP’s balance as start value?',
    confirmText:
      'The flextime start date becomes {date} and the start balance {hours} h ("GLZ-Saldo Vorperiode" from SAP). Days before {date} then no longer count for your flextime balance. You can undo it.',
    adjustCarryOver: 'Adjust carry-over',
    adjustCarryOverTip:
      'Changes the carry-over of the vacation year {year} so that your remaining vacation at the end of the period equals SAP’s "Resturlaub".',
    carryOverConfirmTitle: 'Adjust the vacation carry-over?',
    carryOverConfirmText:
      'Carry-over into the vacation year {year}: {old} h becomes {new} h. Your remaining vacation on {date} then equals SAP’s {sap} h. Your vacation year starts on {start} (Settings > Vacation) - if SAP starts it on another day, change that first. You can undo it.',
    carryOverTooLarge:
      'Not adjusted: the carry-over would have to be {hours} h, more than 999 h. Check the entitlement and the start of the vacation year in Settings > Vacation.'
  },
  transfers: {
    title: 'Flextime transfers',
    date: 'Date',
    text: 'Transfer',
    hours: 'Hours',
    status: 'In TimeLedger',
    inApp: 'There as a flextime correction',
    missing: 'Missing',
    byPayout: 'Covered by the monthly payout',
    double: 'Counted twice: monthly payout and flextime correction',
    removeCorrection: 'Delete correction',
    missingPayout: 'SAP has booked no payout for {month}',
    missingPayoutHint:
      'Your setting deducts {hours} h at this month end. If SAP books it later, mark the month as paid out again in the Timesheet or in Settings.',
    cancelPayout: 'Cancel payout for this month',
    cancelled: 'Cancelled by a flextime correction'
  },
  coreTime: {
    title: 'Core-time violations',
    date: 'Date',
    hours: 'SAP',
    app: 'TimeLedger',
    hint: 'Shows a hint ({hours} h not covered)',
    noHint: 'Shows no hint'
  },
  warnings: {
    title: 'Lines that could not be read',
    show: 'Show {count} lines',
    showOne: 'Show 1 line',
    hide: 'Hide lines',
    line: 'Line {line}',
    codes: {
      unreadableLine: 'could not be read',
      dayOutsidePeriod: 'day outside the evaluation period',
      duplicateDay: 'the day appears twice',
      noDayValues: 'a day without figures',
      weekSumMismatch: 'the week total does not match the days read - check this week',
      endBeforeStart: 'an interval ends before it starts',
      noColumnHeader: 'no column header found; figures were read by their order'
    }
  }
}
