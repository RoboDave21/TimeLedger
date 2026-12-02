/** English texts of the Projects screen and its categories dialog. */
export const projects = {
  search: 'Name or receiver',
  searchLabel: 'Search projects',
  filterLabel: 'Which projects',
  filter: {
    active: 'Active',
    archived: 'Archived',
    all: 'All',
    unnamed: 'Without a name',
    noReceiver: 'Without a receiver',
    unnamedSubs: 'Sub-positions without a name'
  },
  unnamed: {
    countOne: '1 project has no name yet, only a receiver.',
    count: '{count} projects have no name yet, only a receiver.',
    showOnly: 'Show only these',
    showAll: 'Show all again'
  },
  unnamedSubs: {
    countOne: '1 project has sub-positions without a name.',
    count: '{count} projects have sub-positions without a name.'
  },
  newProject: 'New project',
  categoryFilter: {
    all: 'All categories',
    several: '{count} categories',
    label: 'Category filter: {current}',
    menu: 'Show categories',
    edit: 'Edit categories…'
  },
  listLabel: 'Projects',
  columns: {
    name: 'Name',
    code: 'Receiver',
    codeTip: 'SAP receiver: PSP element or cost center',
    hours: 'Hours',
    hoursTip: 'All hours ever assigned to the project (single days and whole weeks)',
    lastUsed: 'Last used',
    lastUsedTip: 'Last day with hours on the project',
    actions: 'Actions'
  },
  sortedAsc: 'sorted ascending',
  sortedDesc: 'sorted descending',
  countOne: '1 project',
  countMany: '{count} projects',
  moreRows: 'Showing {shown} of {total}.',
  showAllRows: 'Show all {total}',
  noCategory: 'Without category',
  collapseGroup: 'Collapse {category}',
  expandGroup: 'Expand {category}',
  neverUsed: 'never',
  neverUsedTip: 'No hours assigned yet',
  archivedBadge: 'Archived',
  missingCode: 'No receiver yet - this project cannot be booked in SAP until it has one.',
  sameCode: 'Possible duplicate: the same receiver as {names}. Only a hint - it can be intended.',
  sameName:
    'Possible duplicate: another project in this category has the same name. Only a hint - it can be intended.',
  merge: {
    hint: 'Same number as {code}',
    button: 'Merge…',
    hintTip:
      '{code} is the same SAP project in another spelling: at a changeover SAP put an "M" in front. Merging makes one project with both spellings - nothing is lost.',
    menu: 'Merge with {code}…',
    title: 'Merge projects',
    description:
      'Both are one SAP project in two spellings. Afterwards there is one project; "Copy for SAP" uses in each month the spelling of then.',
    newer: 'Newer spelling',
    older: 'Older spelling',
    unnamed: 'no name yet',
    hours: '{hours} h in total',
    noHours: 'No hours yet',
    months: 'Hours {range}',
    booked: '{hours} h booked in SAP',
    notBooked: 'Nothing booked in SAP',
    note: 'Note',
    noNote: 'No note',
    keepTitle: 'What stays',
    allSame: 'Name, category, colour and note are the same - nothing to choose.',
    colourLike: 'like category',
    bothNotes: 'Both',
    resultTitle: 'Result',
    result: 'One project: {name} · {spellings} · {hours} h',
    spellingUntil: '{code} until {month}',
    spellingSince: '{code} since {month}',
    spellingBetween: '{code} {range}',
    overlap:
      '{older} also has hours from {month} on ({hours} h). The change is set to {month}, where {newer} starts: these hours are then booked as {newer}.',
    moves:
      'Every hour, "Whole week" and SAP booking of {older} moves to it; hours of both on the same day are added up. {older} is then removed.',
    later: 'You can change the months later in the project under "Spellings in SAP".',
    confirm: 'Merge',
    done: '"{name}" merged: one project with both spellings.'
  },
  actions: {
    edit: 'Edit',
    archive: 'Archive',
    restore: 'Restore',
    delete: 'Delete',
    menu: 'Actions for {name}'
  },
  archived: '"{name}" archived - no longer offered when assigning hours.',
  restored: '"{name}" restored.',
  deleted: '"{name}" deleted.',
  undo: 'Undo',
  cannotDeleteTitle: '"{name}" cannot be deleted',
  cannotDeleteText:
    'Hours or SAP bookings refer to this project; deleting it would change past figures. Archive it instead: it is no longer offered when assigning hours, and its hours stay.',
  cannotDeleteArchived:
    'Hours or SAP bookings refer to this project, so it stays. It is already archived and no longer offered when assigning hours.',
  archiveInstead: 'Archive instead',
  emptyTitle: 'No projects yet',
  emptyText:
    'Projects are what you assign your hours to: create the first one, or bring them in from your old Excel workbook.',
  toImport: 'Go to Import',
  noMatchTitle: 'No matching projects',
  noMatchText: 'Try another search, or show all projects including archived ones.',
  showAll: 'Show all projects',
  noMatchInSelection: 'No projects in this selection',
  noMatchInSelectionText:
    'The chosen categories have no projects that match the search and "Which projects".',
  categories: {
    title: 'Categories',
    description:
      'Categories group your projects. Their order here is the order everywhere in the app.',
    name: 'Name of the category',
    colour: 'Colour of {name}',
    colourList: 'Colours',
    colours: {
      slate: 'Slate',
      violet: 'Violet',
      cyan: 'Cyan',
      amber: 'Amber',
      pink: 'Pink',
      blue: 'Blue',
      teal: 'Teal',
      olive: 'Olive',
      rose: 'Rose',
      brown: 'Brown',
      custom: 'Current colour'
    },
    moveUp: 'Move up',
    moveDown: 'Move down',
    delete: 'Delete category',
    add: 'Add category',
    newName: 'New category',
    notEmpty:
      '"{name}" still has projects ({count}). To delete the category, first move its projects to another category.',
    nameMissing: 'A category needs a name.',
    deleted: 'Category "{name}" deleted.',
    done: 'Done'
  }
}
