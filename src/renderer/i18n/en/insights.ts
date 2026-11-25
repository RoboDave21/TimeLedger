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
    homeOfficeDays: 'Home-office days',
    homeOfficeDaysTip: 'Days with at least one home-office interval',
    businessTripDays: 'Business-trip days',
    businessTripDaysTip: 'Days with at least one business-trip or passive-travel interval',
    trainingDays: 'Training days',
    trainingDaysTip: 'Days with a training interval or a whole day of training',
    shortTimeDaysValue: '{count} days',
    shortTimeDaysOne: '1 day',
    shortTimeDaysTip: 'Working days of short-time work (each costs its target in flextime)',
    vacationDays: 'Vacation days',
    vacationDaysTip: 'Working days with vacation (a half day counts as one)',
    flextimeAt: 'Flextime balance on {date}',
    flextimeTip:
      'The running flextime balance at the end of that day - not the same as the overtime of the period'
  },
  hoursOverTime: {
    title: 'Hours over time',
    subtitleMonths: 'Worked hours per month by category; the line on each bar is the target',
    subtitleWeeks: 'Worked hours per week by category; the line on each bar is the target',
    worked: 'Worked',
    target: 'Target',
    rest: 'Rest, cost center',
    tableCaption: 'Worked hours by category and target per {bucket}'
  },
  byCategory: {
    title: 'By category',
    subtitle: 'Hours and share of the worked time; click a category to filter the project list',
    filterTip: 'Show only {category} in the project list',
    filterActive: 'Shown in the project list: {category}. Click again to show all.',
    rest: 'Rest, cost center'
  },
  topProjects: {
    title: 'Top projects',
    subtitle: 'The ten projects with the most hours',
    allProjects: 'All projects',
    more: '{count} more projects in the list below'
  },
  overtime: {
    title: 'Overtime and flextime',
    subtitleMonths:
      'Overtime per month (bars) and the flextime balance at the end of each month (line)',
    subtitleWeeks:
      'Overtime per week (bars) and the flextime balance at the end of each week (line)',
    overtime: 'Overtime',
    balance: 'Flextime balance',
    tableCaption: 'Overtime and flextime balance per {bucket}'
  },
  weekdays: {
    title: 'Weekdays',
    subtitle:
      'Average worked hours on normal working days (no absence, no holiday) against the target of the day',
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
