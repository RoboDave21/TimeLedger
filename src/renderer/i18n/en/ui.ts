/** English texts built into the generic ui components and the shared domain components. */
export const ui = {
  search: 'Search...',
  noResults: 'No results',
  dismiss: 'Dismiss',
  closePanel: 'Close panel',
  notifications: 'Notifications',
  dismissNotification: 'Dismiss notification',
  hoursHint: 'Enter hours from 0 to {max}, like 8, 8.5 or 8:30.',
  signedHoursHint: 'Enter hours from -{max} to {max}, like 8, -2.5 or 8:30.',
  numberHint: 'Enter a whole number from {min} to {max}.',
  clockHint: 'Enter a time like 7:30, 0730 or 7.',
  refused: 'Not saved.',
  profileGap: {
    text: 'Missing in your profile: {fields}. These values appear in every SAP line.',
    open: 'Open profile'
  },
  loading: 'Loading',
  fileDrop: {
    dropFile: 'Drop file here',
    dropFiles: 'Drop files here',
    wrongType: 'This file does not fit here - expected: {types}.',
    tooMany: 'Only one file at a time here.',
    tooManyMax: 'At most {count} files at a time here.'
  },
  keys: { ctrl: 'Ctrl', shift: 'Shift' },
  save: {
    saved: 'Saved',
    saving: 'Saving...',
    notSaved: 'Not saved',
    savedTip: 'All changes saved',
    errorTip: 'Not saved - the last save failed',
    retryLabel: 'Retry saving'
  },
  projects: {
    pinned: 'Pinned',
    recent: 'Recent',
    now: 'Now',
    noCategory: 'Other',
    search: 'Search name or receiver...',
    noMatch: 'No matching project',
    listLabel: 'Projects',
    create: 'Create project "{name}"',
    addProject: 'Add project',
    archived: 'archived',
    archivedSuffix: '{label} - archived',
    unnamedTitle: '{code} - no name yet',
    newTitle: 'New project',
    editTitle: 'Edit project',
    createButton: 'Create project',
    name: 'Name',
    nameMissing: 'Enter a name or a receiver',
    nameHint: 'May stay empty when the receiver is given - the project then shows its receiver.',
    code: 'Receiver',
    codeHint:
      'SAP receiver: PSP element or cost center. Can be added later, but SAP cannot book the hours without it.',
    category: 'Category',
    colour: 'Colour',
    likeCategory: 'Like category'
  }
}
