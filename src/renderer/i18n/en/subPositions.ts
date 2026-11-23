/**
 * Texts of sub-positions: Settings > Sub-positions, the project dialog, the
 * project list and Insights. `{prefix}` is the receiver start from Settings ("AF").
 */
export const subPositions = {
  settings: {
    intro:
      'In SAP you book {prefix} projects not on the project itself but on sub-positions. Every new {prefix} project gets these sub-positions. In Projects you can give a project more.',
    prefix: 'Applies to projects whose receiver starts with',
    defaultsTitle: 'Your sub-positions',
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
      'In SAP the ending follows the project number and starts with a dot. It is the same for all your {prefix} projects.',
    missingOne: '1 of your {prefix} projects has no sub-positions yet.',
    missingMany: '{count} of your {prefix} projects have no sub-positions yet.',
    give: 'Give them these sub-positions',
    givenOne: '1 project got the sub-positions.',
    givenMany: '{count} projects got the sub-positions.'
  },
  dialog: {
    title: 'Sub-positions',
    codeHint: "The project's PSP element, without a sub-position.",
    onlyHere: 'only here',
    onlyHereTip: 'Not one of your sub-positions in Settings',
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
