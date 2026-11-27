/**
 * Texts of sub-positions: Settings > Sub-positions, the project dialog, the
 * project list and Insights. `{kind}` names the projects of one list ("AF
 * projects"), `{prefix}` its first receiver beginning ("AF").
 */
export const subPositions = {
  settings: {
    intro:
      'Some projects are booked in SAP not on the project number but on sub-positions: the project number plus an ending, e.g. AF123456.3.00.07. Here you list these sub-positions once per number beginning - this has nothing to do with your categories.',
    kindName: '{prefix} projects',
    kindNameEmpty: 'New list',
    listTitle: 'Sub-positions for {prefixes}',
    listTitleEmpty: 'New list',
    prefixes: 'Receiver begins with',
    prefixesHint:
      'The sub-positions below are for projects whose receiver begins like this - the app asks you before a project gets them. Old spellings with an M in front (MAF) count only when they are listed too.',
    addPrefix: '+ Beginning',
    addPrefixTo: 'Add a beginning to {list}',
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
      'In SAP the ending follows the project number and starts with a dot. Renaming or removing an entry here does not change your projects - they keep their sub-positions.',
    askAll: 'Also add it to your {count} existing {prefix} projects?',
    askAllArchived:
      'Also add it to your {count} existing {prefix} projects ({archived} of them archived)?',
    askAllOne: 'Also add it to your existing {prefix} project?',
    addAll: 'Add to all',
    onlyNew: 'Only for new projects',
    addedOne: '"{name}" added to 1 project.',
    addedMany: '"{name}" added to {count} projects.',
    repairOne: '1 project has the sub-position {ending} still without a name',
    repairMany: '{count} projects have the sub-position {ending} still without a name',
    repairApply: 'Take over "{name}"',
    repairedOne: '1 project: sub-position {ending} is now called "{name}".',
    repairedMany: '{count} projects: sub-position {ending} is now called "{name}".',
    missingOne: '1 {prefix} project has no sub-positions yet.',
    missingMany: '{count} {prefix} projects have no sub-positions yet.',
    give: 'Add all',
    givenOne: '1 project got the sub-positions.',
    givenMany: '{count} projects got the sub-positions.',
    removeKind: 'Remove this list',
    kindRemoved: 'List removed. Your projects keep their sub-positions.',
    addKind: 'Add another list (e.g. for EN projects)',
    newKindPlaceholder: 'e.g. EN',
    newKindLabel: 'The new list is for receivers beginning with',
    noKinds: 'No list yet: no project gets sub-positions automatically.'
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
  bare: {
    title: 'Hours on the project itself',
    text: 'This project already has {hours} h on the project itself, from before it had sub-positions. Where should they go?',
    booked:
      '{hours} h of them are marked as booked in SAP: once moved, SAP Booking shows them as changed after booking.',
    moveTo: 'Move the hours to',
    placeholder: 'Choose...',
    keep: 'Keep them on "Without sub-position"',
    missing: 'Choose where the hours on the project itself should go.',
    giveOne:
      '1 of these projects already has {hours} h on the project itself. Where should they go?',
    giveMany:
      '{count} of these projects already have {hours} h on the project itself. Where should they go?',
    giveMoveTo: 'Move the hours of each project to'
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
