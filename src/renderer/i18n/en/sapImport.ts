/**
 * English texts of Import > SAP time statements: filling old years from many
 * monthly SAP time statements (entry, preview per year and month, "What else
 * happens", the take-over and its done state, the notes it stores, the hint
 * on Check). Doc: docs/features/sap-old-years-import.md.
 */
export const sapImport = {
  title: 'Fill old years from SAP time statements',
  intro:
    'GFOS only reaches back 12 months. For older months choose the time statements SAP sends every month - all at once if you like. TimeLedger fills empty days with them: clock times, absences, public holidays, flextime and vacation. Days already in TimeLedger stay as they are - they are only compared.',
  chooseFiles: 'Choose files…',
  chooseFolder: 'Choose a whole folder…',
  reading: 'Reading…',
  dropHint:
    'Or drag the files here - .txt, as many as you like. You see a preview before anything is taken over.',
  exampleHint: 'Browser preview: both buttons load fictitious statements of old years.',
  checkHint: "You compare last month's time statement under Check.",
  openCheck: 'Open Check',
  readFailed: 'The files could not be read: {error}',
  noStatements: 'None of the chosen files is a SAP time statement.',

  head: '{count} time statements · {range}',
  headOne: '1 time statement · {range}',
  chooseOther: 'Choose other files',
  lead: {
    fill: '{count} days will be filled.',
    fillOne: '1 day will be filled.',
    existing: '{count} days are already in TimeLedger and stay as they are.',
    existingOne: '1 day is already in TimeLedger and stays as it is.',
    agree: 'On {percent} of the days SAP calculates exactly like your rules.',
    nothing: 'Nothing to take over: every day of these statements is already in TimeLedger.',
    onlyOther:
      "No empty days to fill. TimeLedger only takes over SAP's monthly balances and the settings below."
  },

  tableLabel: 'Time statements per year',
  columns: {
    year: 'Year',
    months: 'Months',
    times: 'Days with times',
    absent: 'Whole days absent',
    existing: 'Already in TimeLedger',
    skipped: 'Skipped',
    rules: 'How your rules calculate'
  },
  fromMonth: 'from {month}',
  toMonth: 'to {month}',
  expand: 'Show the months of {year}',
  collapse: 'Hide the months of {year}',
  total: 'Total',
  strip: {
    filled: 'will be filled',
    existing: 'already in TimeLedger - stays, only compared',
    mixed: 'partly already in TimeLedger',
    provisional: 'with provisional days (skipped)',
    missing: 'no time statement',
    tip: '{month}: {state}',
    legend: 'What the month squares mean'
  },
  rules: {
    allSame: 'all the same',
    differ: '{count} days differ',
    differOne: '1 day differs',
    show: 'show',
    hide: 'hide',
    compared: 'compared: {count} days differ',
    comparedOne: 'compared: 1 day differs',
    comparedSame: 'compared: all the same',
    inCheck: 'see in Check',
    totalAgree: '{percent} the same',
    notTaken: 'not kept (would be negative)',
    listLabel: 'Days where SAP calculated differently in {year}'
  },
  skipped: {
    provisional: '{count} provisional days',
    provisionalOne: '1 provisional day',
    other: '{count} days skipped',
    otherOne: '1 day skipped',
    missing: '{month} missing',
    missingMany: '{count} months missing',
    days: '{count} days',
    daysOne: '1 day',
    months: '{count} months',
    monthsOne: '1 month'
  },
  month: {
    missing: 'No time statement - the days stay empty.',
    missingNext:
      'No time statement - the days stay empty. What SAP calculated in {month} comes as one correction "{note}" in {next}.',
    existing: 'already in TimeLedger',
    payout: 'Payout {hours} h',
    noPayout: 'No payout',
    correction: '{note} {hours} h',
    entitlement: 'Vacation entitlement {hours} h',
    entitlementExtra: 'Vacation entitlement {hours} h + {extra} h as per SAP',
    duplicate: 'in two files - the later print counts'
  },

  other: {
    title: 'What else happens',
    kinds: 'Kinds of days',
    kindsTimes:
      "Clock times with their kinds as SAP has them (office, home office, doctor's visit)",
    labelDays: '{kind} {count} days',
    labelDaysOne: '{kind} 1 day',
    wholeDays: 'Whole days: {list}',
    wholeDay: '{kind} {count}',
    holidays: 'Public holidays as SAP has them.',
    holidaysRemoved:
      "Not a day off as per SAP: {dates} - SAP shows a working day there, so the day leaves that year's list of public holidays. Statutory public holidays always stay.",
    holidaysChanged: 'Public holidays as SAP has them: {added} added, {removed} removed.',
    flextime: 'Flextime',
    flexStart: "Starts on {date} with SAP's balance {hours} h (until now {oldDate}, {oldHours} h).",
    flexNone:
      "Stays as it is: the statements lie in TimeLedger's own flextime period, they are only compared.",
    payouts: 'Monthly payout in Settings: {amounts}',
    payoutSkips: '{count} months without payout',
    payoutSkipsOne: '1 month without payout',
    corrections:
      'Where SAP starts a month differently than the one before ended, a correction with its reason: {list}',
    correctionCount: '{count} × {reason}',
    monthMissing: 'Month missing',
    transferReason: 'Transfer from SAP',
    junction:
      'On {date} one correction "{note}" of {hours} h meets your current start balance - from there on every balance stays exactly as it is.',
    vacation: 'Vacation',
    yearStartChange:
      'The vacation year will start on {new} instead of {old} - as in SAP. Every vacation year and the vacation balance follow this date from now on.',
    entitlement:
      'Entitlement every year {hours} h, carry-over as per SAP for {count} vacation years.',
    entitlementOne: 'Entitlement every year {hours} h, carry-over as per SAP for 1 vacation year.',
    entitlementNone: 'Entitlement every year {hours} h; no carry-over changes.',
    extra:
      'SAP credited {hours} h more in {count} vacation years - each comes as a vacation correction "{note}" on the first day of the vacation year.',
    extraOne:
      'SAP credited {hours} h more in one vacation year - it comes as a vacation correction "{note}" on the first day of the vacation year.',
    otherEntitlement:
      'In {years} SAP granted less than the entitlement (rest forfeited) - not changed.',
    protectedYears:
      '{count} vacation years with data in TimeLedger stay as they are; their month ends differ from SAP.',
    protectedYearsOne:
      '1 vacation year with data in TimeLedger stays as it is; its month ends differ from SAP.',
    lateReprint:
      'The reprints of {date} show no remaining vacation for {years} - SAP does not reprint old vacation balances. The values come from the prints made back then, where there are any.',
    skipped: 'Skipped',
    provisional: '{count} provisional days (still planned in SAP, not final)',
    provisionalOne: '1 provisional day (still planned in SAP, not final)',
    warning: '{count} days with a reading warning',
    warningOne: '1 day with a reading warning',
    unknownLabel: '{count} days with an unknown absence ({labels})',
    unknownLabelOne: '1 day with an unknown absence ({labels})',
    noLabel: '{count} days with SAP figures but without a label',
    noLabelOne: '1 day with SAP figures but without a label',
    missing: 'Missing: {months}',
    duplicates: '{count} months are in two files - the later print counts.',
    duplicatesOne: '1 month is in two files - the later print counts.',
    unreadable: '{count} files are no time statements and were left out: {names}',
    unreadableOne: '1 file is no time statement and was left out: {names}',
    nothingSkipped: 'Nothing.'
  },

  footer: 'One step - undo with Ctrl+Z. Days already in TimeLedger are never overwritten.',
  apply: 'Take over {count} days',
  applyOne: 'Take over 1 day',
  applyOther: 'Take over',
  applied: '{count} days taken over from SAP time statements',
  appliedOne: '1 day taken over from SAP time statements',
  appliedOther: 'SAP time statements taken over',
  yearStart: {
    suggest:
      'In SAP the vacation year starts on {sap} - that is where the remaining vacation rises. Your setting stays as it is unless you choose this start.',
    use: 'Start on {sap}',
    chosen: 'The vacation year will start on {sap} instead of {own}, as in SAP.',
    keep: 'Keep {own}'
  },
  done: {
    title: '{count} days taken over',
    titleOne: '1 day taken over',
    titleOther: 'SAP time statements taken over',
    text: 'The old years are in TimeLedger now. Ctrl+Z undoes everything in one step.',
    openTimesheet: 'Open {month} in Timesheet',
    openCheck: 'Check flextime and vacation',
    again: 'Choose more files'
  },

  /** Texts the import stores (correction notes, names of public holidays). */
  notes: {
    resetTo40: 'Reset to 40 h',
    missingMonth: '{months} missing',
    missingMonths: '{months} missing',
    recalculation: 'Recalculation as per SAP',
    junction: 'Matched to the previous start value',
    vacationExtra: 'as per SAP',
    holiday: 'Public holiday as per SAP',
    holidayLabel: 'Public holiday as per SAP ({label})',
    sapLabel: 'SAP: {label}'
  },

  /** Check: several files dropped there. */
  checkMany:
    'Several months or old years? Under Import › SAP time statements you take over whole years at once.',
  toImport: 'To Import'
}
