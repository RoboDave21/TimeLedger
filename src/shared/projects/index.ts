/** Public exports of the project logic: sub-positions as booking targets, the format-2 conversion. */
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
  matchesSubPositionPrefix,
  subPositionsFromTemplates,
  withDefaultSubPositions,
  projectsWithoutSubPositions
} from './targets'
export type { TargetRef, ResolvedTarget } from './targets'
export { convertSubPositionCodes, migrateDataToSubPositions } from './convert'
export type { SubPositionDocs, SubPositionConversion, ConvertedProject } from './convert'
