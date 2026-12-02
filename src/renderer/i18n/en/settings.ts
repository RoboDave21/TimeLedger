/** English texts of the Settings screen, one block per section. */
export const settings = {
  sectionsLabel: 'Settings sections',
  sections: {
    profile: 'Profile',
    workingTime: 'Working time',
    timeRules: 'Time rules',
    flextime: 'Flextime',
    vacation: 'Vacation',
    holidays: 'Public holidays',
    booking: 'SAP booking format',
    subPositions: 'Sub-positions',
    appearance: 'Appearance',
    data: 'Data',
    updates: 'Updates'
  },
  profile: {
    intro: 'Who is booking. These values appear in every line of the SAP booking table.',
    firstName: 'First name',
    lastName: 'Last name',
    namesHint: 'Used in the SAP booking text (see SAP booking format).',
    personnelNo: 'Personnel number',
    personnelNoHint: 'Your SAP personnel number.',
    personnelNoDigits: 'SAP personnel numbers usually contain only digits - please check.',
    costCenter: 'Cost center',
    costCenterHint:
      'Your own cost center - the "sending cost center" in SAP. Hours not on a project stay here.',
    activityType: 'Activity type',
    activityTypeHint: 'Usually the same as the cost center.'
  },
  workingTime: {
    intro:
      'Your scheduled hours per weekday. Each day’s target, the overtime and the flextime balance are computed from them.',
    perWeek: 'Per week',
    targetOf: 'Target hours on {day}'
  },
  timeRules: {
    intro1: 'These rules copy how the company time system credits your clock times.',
    intro2:
      'Only time inside the frame time counts. On days with a minimum break, a break you did not clock inside the break window is deducted - but only from the time worked beyond the threshold.',
    intro3: 'Change them only when the time system’s statements show different numbers.',
    frame: 'Frame time',
    frameStart: 'Counts from',
    frameStartHint: 'Work before this time is not credited.',
    frameEnd: 'Counts until',
    frameEndHint: 'Work after this time is not credited.',
    limitOn: 'Limit',
    noLimit: 'No limit',
    breaks: 'Breaks',
    minBreak: 'Minimum break per weekday',
    minBreakHint: 'In minutes. 0 means no break is required on that day.',
    minBreakOf: 'Minimum break on {day} in minutes',
    breakAfter: 'Break applies after',
    breakAfterHint:
      'Hours of work. A missing break is only deducted from the time worked beyond this.',
    window: 'Break window',
    windowFrom: 'Break window from',
    windowTo: 'Break window until',
    windowHint: 'Only gaps between clock intervals inside this window count as a break taken.',
    problems: {
      frameOrder: 'The frame time must end after it starts - not saved.',
      windowOrder: 'The break window must end after it starts - not saved.',
      breakRange: 'Enter 0 to 240 minutes - not saved.',
      breakAfterRange: 'Enter 0 to 16 hours - not saved.',
      coreOrder: 'A core time window must end after it starts - not saved.',
      coreOverlap: 'Core time windows of one day must not overlap - not saved.',
      coreCount: 'At most 3 core time windows per day - not saved.'
    },
    core: 'Core time',
    coreHint:
      'Information only: a day whose clocked times leave part of its core time open gets a quiet hint in the Timesheet. Nothing is deducted or counted here.',
    coreNone: 'No core time',
    coreFrom: 'Core time {window} on {day}: start',
    coreTo: 'Core time {window} on {day}: end',
    coreRemove: 'Remove core time {window} on {day}',
    coreAdd: 'Add core time on {day} ({window})',
    coreFull: 'No more core time can be added on {day}',
    example: 'Example with these rules',
    exampleLine: '{day} {start} – {end} without a break → {hours} h credited',
    exampleClocked: '{duration} clocked',
    exampleFrameCut: '{minutes} outside the frame time',
    exampleBreak: '{minutes} missing break deducted',
    exampleNothing: 'nothing deducted',
    reset: 'Reset to defaults',
    resetTitle: 'Reset the time rules?',
    resetMessage:
      'Frame time 06:45 – 19:00, 30 minutes break Monday to Thursday after 6 hours of work, break window 11:30 – 13:30, core time Monday to Thursday 08:30 – 11:30 and 13:30 – 16:00, Friday 08:30 – 12:00. You can undo this.',
    resetConfirm: 'Reset'
  },
  flextime: {
    intro:
      'Your flextime balance: the start balance plus every day’s overtime from the start date, plus corrections.',
    startBalance: 'Start balance',
    startBalanceHint:
      'Balance at the beginning of the start date, as on the time system’s statement. May be negative.',
    startDate: 'Start date',
    startDateHint: 'Days before this date are ignored for the balance.',
    current: 'Balance today',
    corrections: 'Corrections',
    correctionsHint:
      'Payouts or corrections made by HR. Positive hours add to the balance, negative ones subtract.',
    payouts: 'Monthly payout',
    payoutsHint:
      'Hours taken off the flextime balance at the end of every month, like the "Umbuchung" on the SAP time statement. The arrangement differs per employee. A row applies from its month until the next row; 0 h stops the payout.',
    payoutsEmpty: 'No monthly payout.',
    payoutFrom: 'From',
    payoutHours: 'Hours',
    payoutMonthOf: 'Month from which the payout applies',
    payoutYearOf: 'Year from which the payout applies',
    payoutHoursOf: 'Hours paid out per month',
    payoutPerMonth: 'per month',
    payoutAdd: 'Add row',
    payoutRemove: 'Remove row',
    payoutSummary:
      'From {month}, {hours} h are taken off the flextime account at the end of every month.',
    payoutSummaryStop: 'From {month}, nothing is taken off.',
    skipsTitle: 'Months without payout',
    skipsHint:
      'Nothing is taken off at the end of these months. You can also mark a month in the Timesheet, in the panel with the month’s figures.',
    skipsEmpty: 'None.',
    skipNotDeducted: '{hours} h not taken off',
    skipNoPayout: 'No payout set for this month',
    skipMonthOf: 'Month without payout',
    skipYearOf: 'Year of the month without payout',
    skipAdd: 'Add month',
    skipRemove: 'Remove {month}: paid out after all'
  },
  vacation: {
    intro:
      'Your vacation account per vacation year: entitlement plus carry-over and corrections, minus the vacation hours you took or planned.',
    entitlement: 'Entitlement per year',
    entitlementHint: 'In hours, as on your statement.',
    carryOver: 'Carry-over',
    carryOverHint:
      'Hours carried over into a vacation year from the one before. May be negative. The SAP check can set the right value.',
    carryOverOf: 'Carry-over into {year}',
    yearStart: 'Vacation year starts on',
    yearStartDay: 'Day',
    yearStartMonth: 'Month',
    yearStartHint:
      'Your yearly entitlement is granted on this day every year. It differs per employee - usually the day you joined the company.',
    yearStartConfirmTitle: 'Change the start of the vacation year?',
    yearStartConfirmText:
      'Your carry-over values stay under their year, but they now belong to differently cut vacation years. Check them afterwards - the SAP check can set the right one. You can undo it.',
    yearStartConfirm: 'Change start',
    corrections: 'Corrections',
    correctionsHint:
      'Extra hours granted or corrections made by HR. Positive hours add to the vacation year of their date, negative ones subtract.',
    summary: 'Vacation year {year}',
    figures: {
      entitlement: 'Entitlement',
      carryOver: 'Carry-over',
      corrections: 'Corrections',
      taken: 'Taken',
      planned: 'Planned',
      remaining: 'Remaining'
    },
    takenTip: 'Vacation hours up to today',
    plannedTip: 'Vacation hours after today'
  },
  adjustments: {
    date: 'Date',
    hours: 'Hours',
    note: 'Note',
    notePlaceholder: 'e.g. payout',
    add: 'Add correction',
    remove: 'Remove correction',
    empty: 'No corrections yet.',
    dateOf: 'Date of the correction',
    hoursOf: 'Hours of the correction (minus subtracts)',
    noteOf: 'Note of the correction'
  },
  booking: {
    intro: 'How the SAP booking table looks and what "Copy for SAP" puts on the clipboard.',
    template: 'Booking text',
    templateHint:
      'Placeholders: {lastName} last name, {firstName} first name, {period} the booked period, written in the language of the period below (e.g. "{example}").',
    unknownPlaceholders:
      'Unknown placeholders: {list}. They would appear in every SAP line exactly as typed.',
    templateMissing: 'The booking text must not be empty.',
    preview: 'Looks like: {text}',
    appendNote:
      'For some categories " - project name" is added (see "Project name in the booking text" below).',
    appendTitle: 'Project name in the booking text',
    appendHint:
      'Several items booked to one receiver - meetings, training, ... on your cost center - can only be told apart in SAP by their text. For the categories ticked here, " - project name" is added to the booking text. The import of SAP bookings uses it too, to find the right project.',
    appendFor: 'Add the project name for:',
    appendExample: 'Example: {text}',
    appendNone: 'No category ticked: booking texts get no project name.',
    periodLanguage: 'Language of the period',
    periodLanguageHint: 'Month names in the booking text; independent of the app language.',
    decimal: 'Decimal separator',
    decimalHint: 'For the hours in the copied table.',
    comma: 'Comma (8,5)',
    point: 'Point (8.5)',
    columns: 'Columns of "Copy for SAP"',
    columnsHint:
      "Every copied line has SAP's seven columns in SAP's order, so it pastes straight into SAP's grid. A column switched off stays an empty cell - the other columns do not move. The project name is shown in the booking table but not copied. At least one column stays selected.",
    headerRow: "Include a header row (SAP's column titles)",
    columnOff: '(empty)',
    copyPreview: 'One copied line',
    sampleProject: 'Plant Alpha'
  },
  appearance: {
    theme: 'Theme',
    language: 'Language',
    languageHint:
      'Applies to the whole app. The SAP booking text has its own setting (SAP booking format).',
    weekends: 'Show weekends',
    weekendsHint: 'Saturday and Sunday in the timesheet even when they hold no data.'
  },
  data: {
    location: 'Where your data is stored',
    locationHint:
      'All data is in this folder as JSON files. Every change is saved automatically within a second.',
    openFolder: 'Open folder',
    moveFolder: 'Move data folder...',
    moveHint:
      'Pick a new folder. If it already contains TimeLedger data, that data is used from then on; if it is empty, your files are copied there; a folder with other files is refused. The old folder is never deleted.',
    moveConfirmTitle: 'Move the data folder?',
    moveConfirmMessage:
      'Next you pick the new folder. If it already contains TimeLedger data, that data is used instead of the current data; if it is empty, your files are copied there; a folder with other files is refused. The old folder stays as it is.',
    moveConfirm: 'Pick folder',
    moved: 'Data folder changed to {path}.',
    previewOnly:
      'Not available in the browser preview - the desktop app keeps your data in a folder.',
    previewFolder: '(browser preview - demo data, no folder)',
    backupPreviewOnly:
      '"Create backup now" is not available in the browser preview - there is no data folder to write the backup to. Export and import work.',
    backups: 'Backups',
    backupsHint:
      'The app makes a backup on every start. A backup file holds everything and can be imported on another computer.',
    backupNow: 'Create backup now',
    backupDone: 'Backup created: {path}',
    exportFile: 'Export everything to a file...',
    exported: 'Exported to {path}',
    importFile: 'Import from a backup file...',
    importTitle: 'Replace all data with this backup?',
    importIntro:
      'All your current data is replaced by the content of the file. A backup of the data folder is made first (in its "backups" folder); in the app itself this cannot be undone.',
    importName: 'Person',
    importProjects: 'Projects',
    importProjectsValue: '{count} ({archived} archived)',
    importDays: 'Days with data',
    importPeriod: 'Period',
    importBookings: 'SAP bookings',
    importConfirm: 'Replace all data',
    imported: 'Backup imported.',
    backupErrors: {
      notABackup: 'This file is not a TimeLedger backup.',
      newerVersion:
        'This backup was written by a newer TimeLedger version. Please update TimeLedger first.',
      damaged: 'This backup file is damaged and cannot be imported.',
      invalid:
        'This backup file contains a value TimeLedger never writes, at: {place}. Nothing was imported.'
    },
    nothing: '-',
    version: 'App version',
    demo: 'Demo data',
    demoHint: 'Development only: replaces all data with fictitious demo data.',
    demoLoad: 'Load demo data',
    demoTitle: 'Replace all data with demo data?',
    demoMessage:
      'Everything is replaced by fictitious demo data. This cannot be undone in the app.',
    demoConfirm: 'Load demo data',
    demoLoaded: 'Demo data loaded.'
  }
}
