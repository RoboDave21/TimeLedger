/** Public exports of the project logic: sub-positions as booking targets, kinds of projects with sub-positions, the format-2 conversion. */
export {
  targetKey,
  splitTargetKey,
  projectIdOfKey,
  subPositionPart,
  hasSubPositions,
  findSubPosition,
  fullReceiver,
  resolveTarget,
  targetName,
  normalizeEnding,
  subPositionsFromTemplates
} from './targets'
export type { TargetRef, ResolvedTarget } from './targets'
export {
  cleanPrefix,
  kindForReceiver,
  kindWithPrefix,
  allDefaultTemplates,
  withDefaultSubPositions,
  projectsWithoutSubPositions,
  defaultSubPositionSettings,
  normalizeSubPositionSettings
} from './subPositionKinds'
export {
  sameEnding,
  isUnnamedSubPosition,
  unnamedSubPositions,
  hasUnnamedSubPositions,
  projectsOfList,
  projectsLackingEnding,
  withEntryAdded,
  nameRepairs,
  withNamesRepaired,
  listNameForEnding
} from './subPositionLists'
export type { NameRepair } from './subPositionLists'
export { convertSubPositionCodes, migrateDataToSubPositions } from './convert'
export type { SubPositionDocs, SubPositionConversion, ConvertedProject } from './convert'
export { projectName, isUnnamed, lacksNameAndCode } from './names'
export { swapInList, planRowSwap, joinNotes } from './rowSwap'
export { bareHoursOf, withBareHoursMoved } from './bareHours'
export type { BareHours } from './bareHours'
export type { RowSwapPlan } from './rowSwap'
