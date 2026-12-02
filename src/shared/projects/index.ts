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
export { planRowAcross } from './rowPlans'
export type { RowPlanAcross } from './rowPlans'
export { bareHoursOf, withBareHoursMoved } from './bareHours'
export type { BareHours } from './bareHours'
export type { RowSwapPlan } from './rowSwap'
export {
  isMonthKey,
  monthKeyOf,
  shiftMonthKey,
  firstDayOf,
  sameSpelling,
  isMSpellingOf,
  tidySpellings,
  spellingsOf,
  storedSpellings,
  withStoredSpellings,
  spellingIn,
  codeInMonth,
  receiverOn,
  spellingParts,
  withSpellingMonth,
  withEarlierSpelling,
  withoutSpelling,
  suggestedEarlierSpelling
} from './spellings'
export type { SpellingPart } from './spellings'
export { learnSpellings, sameSpellings } from './spellingFacts'
export type { SpellingFact } from './spellingFacts'
export { projectMonthHours, spellingUsage } from './spellingUsage'
export type { SpellingUsage } from './spellingUsage'
export {
  receiverMatchKey,
  hasMSpelling,
  isMergePair,
  mergePartners,
  pairInOrder
} from './mergePairs'
export { projectActivity, mergedSpellings } from './mergeSpellings'
export type { MergedSpellings } from './mergeSpellings'
export {
  joinSubPositions,
  mergeRetarget,
  retargetAllocations,
  retargetRecord
} from './mergeTargets'
export type { Retarget } from './mergeTargets'
export { planMerge, mergeProjects, preferredProject, defaultMergeChoices } from './mergeProjects'
export type { MergeChoices, MergePlan, MergeResult } from './mergeProjects'
