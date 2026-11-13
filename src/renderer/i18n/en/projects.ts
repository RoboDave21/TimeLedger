/** English texts of the Projects screen and its categories dialog. */
export const projects = {
  search: 'Name or code',
  searchLabel: 'Search projects',
  filterLabel: 'Which projects',
  filter: { active: 'Active', archived: 'Archived', all: 'All' },
  newProject: 'New project',
  categoriesButton: 'Categories',
  listLabel: 'Projects',
  columns: {
    name: 'Name',
    code: 'Code',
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
  noCategory: 'Without category',
  collapseGroup: 'Collapse {category}',
  expandGroup: 'Expand {category}',
  neverUsed: 'never',
  neverUsedTip: 'No hours assigned yet',
  archivedBadge: 'Archived',
  missingCode: 'No code yet - this project cannot be booked in SAP until it has one.',
  sameCode: 'Same code as: {names}',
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
    appendName: 'Add the project name to the SAP booking text',
    appendExample: 'Example: {text}',
    add: 'Add category',
    newName: 'New category',
    notEmpty:
      '"{name}" still has projects ({count}). Move them to another category first, then delete it.',
    deleted: 'Category "{name}" deleted.',
    done: 'Done'
  }
}
