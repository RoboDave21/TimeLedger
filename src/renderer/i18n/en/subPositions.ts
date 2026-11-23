/**
 * Texts of sub-positions: Settings > Sub-positions, the project dialog, the
 * project list and Insights. `{kind}` is the name of a project kind ("AF projects").
 */
export const subPositions = {
  settings: {
    intro:
      'Some projects are booked in SAP not on the project itself but on sub-positions: the project number plus an ending. Here you set which projects these are and which sub-positions they get. In Projects you can give a single project more.',
    kindName: '{prefix} projects',
    kindNameEmpty: 'New project kind',
    prefixes: 'Receiver begins with',
    prefixesHint:
      'Projects whose receiver begins like this get the sub-positions below. Old spellings with an M in front (MAF) count only when they are listed too.',
    addPrefix: '+ Beginning',
    addPrefixTo: 'Add a beginning to {kind}',
    removePrefix: 'Remove {prefix}',
    defaultsTitle: 'Sub-positions',
    name: 'Name',
    namePlaceholder: 'e.g. Plant design',
    ending: 'Ending',
    endingPlaceholder: '.3.00.07',
    endingOf: 'Ending of {name}',
    example: 'How the receiver looks',
    endingRefused: 'An ending is needed, and each ending only once.',
    add: 'Add sub-position',
    moveUp: 'Move up',
    moveDown: 'Move down',
    remove: 'Remove {name}',
    endingHint:
      'In SAP the ending follows the project number and starts with a dot. It is the same for all projects of a kind.',
    missingOne: '1 of your {kind} has no sub-positions yet.',
    missingMany: '{count} of your {kind} have no sub-positions yet.',
    give: 'Give them these sub-positions',
    givenOne: '1 project got the sub-positions.',
    givenMany: '{count} projects got the sub-positions.',
    removeKind: 'Remove {kind}',
    kindRemoved: '{kind} removed.',
    addKind: 'Add project kind',
    newKindPlaceholder: 'e.g. EN',
    newKindLabel: 'Receiver of the new project kind begins with',
    noKinds: 'No project kind yet: no project gets sub-positions automatically.'
  },
  dialog: {
    title: 'Sub-positions',
    codeHint: "The project's PSP element, without a sub-position.",
    onlyHere: 'only here',
    onlyHereTip: 'Not one of the sub-positions of the {kind} in Settings',
    onlyHereTipAny: 'Not one of the sub-positions in Settings',
    hint: 'Booked on receiver + ending, e.g. {example}. A sub-position with hours cannot be removed.',
    inUse: 'Has hours or bookings - cannot be removed',
    add: 'Add sub-position',
    remove: 'Remove {name}'
  },
  list: {
    withoutSub: 'Without sub-position',
    withoutSubTip: 'Hours on the project itself (from before it had sub-positions)'
  },
  insights: {
    title: 'By sub-position',
    projectItself: 'Project itself'
  }
}
