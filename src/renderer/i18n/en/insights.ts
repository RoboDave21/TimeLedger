/** English texts of the Insights screen: period, figures, charts, the project table and panel. */
export const insights = {
  period: {
    label: 'Period',
    kinds: { year: 'Year', month: 'Month', custom: 'Custom range' },
    previous: 'Previous period',
    next: 'Next period',
    from: 'From',
    to: 'To',
    upToToday: 'Up to today, {date}'
  },
  figures: {
    label: 'Figures of the period',
    shareSub: 'Share {share}',
    workingDays: 'Working days',
    workingDaysTip: 'Days with worked hours',
    homeOfficeDaysTip: 'Days with at least one home-office interval and no business trip',
    vacationDaysTip: 'Working days with vacation (a half day counts as one)'
  },
  timeline: {
    title: 'Over time',
    perMonth: 'per month',
    perWeek: 'per week',
    infoMonths:
      'Per month: worked hours by category (the line on each bar is the target), the overtime of the month and the flextime balance at its end. The balance also moves with payouts and corrections, so it is not simply the overtime added up.',
    infoWeeks:
      'Per week: worked hours by category (the line on each bar is the target), the overtime of the week and the flextime balance at its end. The balance also moves with payouts and corrections, so it is not simply the overtime added up.',
    worked: 'Worked',
    target: 'Target',
    rest: 'Rest, cost center',
    overtime: 'Overtime',
    balance: 'Flextime balance',
    tableCaption: 'Worked hours by category, target, overtime and flextime balance per {bucket}'
  },
  days: {
    title: {
      year: 'The year in days',
      month: 'The month in days',
      custom: 'The period in days'
    },
    info: "One square per working day, in the colour of what the day was: white worked in the office, a breath of green home office, apricot a business trip; blue vacation, violet flextime off, olive short-time work, rosé sick and doctor's visit, grey holidays and weekends. Half green: only part of the work was home office. Half filled in another colour: part of a worked day was away. Click a square to open the day in the Timesheet.",
    workedHours: 'Worked {hours}',
    holidayNamed: 'Holiday: {name}',
    noData: 'Nothing recorded',
    free: 'No working day',
    future: 'After today - not counted yet',
    legend: 'Kinds of days',
    ofWhich: 'Of which:',
    office: 'Office',
    officeTip: 'Worked days without home office or business trip',
    businessTripTip:
      'Days with a business trip; counted here even if part of the day was home office',
    away: 'Away',
    sickOrDoctor: "Sick / doctor's visit",
    sickOrDoctorTip: "Days sick: {sick} · with a doctor's visit: {doctor}",
    withPlace: '{worked} · {place}',
    homeOfficePart: 'Partly home office',
    homePartNote: 'Half green: partly home office',
    homeOfficeTip:
      'Days with home office and no business trip ({part} of them only partly: half green, the rest of the work in the office or at a training)',
    trainingTip: 'Days with a training interval or a whole day of training',
    holidays: 'Holidays',
    partNote: 'Half filled: part of the day'
  },
  byCategory: {
    title: 'By category',
    info: 'Hours and share of the worked time per category. Click a category to show only its projects in the list below; click it again to show all.',
    filterTip: 'Show only {category} in the project list',
    filterOn: 'Project list: {category}',
    rest: 'Rest, cost center'
  },
  weekdays: {
    title: 'Weekdays',
    subtitle: 'average on working days',
    info: 'Average worked hours per weekday on normal working days (no absence, no holiday), against the target of that weekday.',
    average: 'Average',
    target: 'Target',
    days: 'Average of {count} days',
    noDays: 'No normal working days',
    tableCaption: 'Average worked hours and target per weekday'
  },
  bucket: {
    month: 'month',
    week: 'week',
    monthHeader: 'Month',
    weekHeader: 'Week'
  },
  table: {
    title: 'All projects',
    subtitle: 'Every project with hours in the period, archived ones included',
    project: 'Project',
    category: 'Category',
    code: 'Receiver',
    hours: 'Hours',
    share: 'Share',
    days: 'Days with hours',
    first: 'First day',
    last: 'Last day',
    total: 'Total',
    totalOf: 'Total of {count} projects',
    search: 'Search projects',
    allCategories: 'All categories',
    categoryFilter: 'Category',
    exportCsv: 'Export CSV',
    exported: 'Saved as {file}',
    exportFailed: 'Could not save the CSV file: {error}',
    fileName: 'Projects {from} to {to}.csv',
    archived: 'Archived',
    noMatch: 'No project matches the filter.',
    sortBy: 'Sort by: {column}',
    openProject: 'Show {name}'
  },
  csv: {
    hours: 'Hours',
    share: 'Share (%)',
    archived: 'Archived',
    yes: 'yes'
  },
  panel: {
    hoursPerMonth: 'Hours per month',
    total: 'Total in the period',
    share: 'Share of worked',
    days: 'Days with hours',
    openInProjects: 'Open in Projects',
    archived: 'Archived project'
  },
  empty: {
    title: 'No worked hours in this period',
    text: 'Choose another period, or record your times in the Timesheet.',
    futureTitle: 'This period has not started yet',
    futureText: 'Days after today are not counted. Go back to today to see your figures.'
  },
  noCategory: 'No category'
}
