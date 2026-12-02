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
  sameCode: 'Same receiver as: {names}',
  sameName: 'Another project in this category has the same name.',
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
