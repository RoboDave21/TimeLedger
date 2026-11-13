/** English texts of the app shell: navigation, top bar, startup, errors, undo/redo, theme, language. */
export const shell = {
  views: {
    timesheet: 'Timesheet',
    booking: 'Booking',
    insights: 'Insights',
    projects: 'Projects',
    import: 'Import',
    settings: 'Settings',
    gallery: 'UI gallery'
  },
  mainNavigation: 'Main',
  loading: 'Loading your data...',
  loadErrorTitle: 'TimeLedger could not load your data',
  loadErrorUnknown: 'Unknown error.',
  loadErrorHint:
    'Your files were not changed. Try again; if it keeps failing, check the data folder.',
  tryAgain: 'Try again',
  viewErrorTitle: '{view} ran into a problem',
  viewErrorText: 'Your data is safe - this only affects this screen. Message: {message}',
  reloadView: 'Reload view',
  corruptTitle: 'Some data files could not be read',
  corruptText:
    '{files} - each was renamed (kept as "*.corrupt-...") and replaced by defaults. Restore a backup in Settings if data is missing.',
  demoData: 'Demo data',
  demoDataTip: 'Browser preview: demo data, kept only in this browser',
  undoAction: 'Undo: {action}',
  nothingToUndo: 'Nothing to undo',
  redoAction: 'Redo: {action}',
  nothingToRedo: 'Nothing to redo',
  themeLabel: 'Theme: {current} (click for {next})',
  themes: { system: 'System', light: 'Light', dark: 'Dark' },
  languageLabel: 'Language: {current}',
  languageSystem: 'System ({language})',
  expandSidebar: 'Expand sidebar',
  collapseSidebar: 'Collapse sidebar',
  flextime: 'Flextime',
  flextimeTip: 'Flextime balance at the end of today',
  vacation: 'Vacation',
  vacationTip: 'Vacation left this year (taken and planned days subtracted)',
  vacationDaysTip: 'About {days} days left this year (1 day = {dayHours} h), planned days included',
  placeholders: {
    booking: 'Prepare the SAP booking for a period, copy it in SAP format and mark it as entered.',
    insights: 'Totals, trends, flextime and vacation over time, and where your hours went.',
    projects:
      'Manage projects and categories: SAP codes, pinned projects, archive what is finished.',
    import: 'Bring in clock times from the time system (paste) and your old Excel workbook.',
    settings:
      'Your profile, weekly hours, time rules, balances, booking format, display and data folder.'
  }
}
