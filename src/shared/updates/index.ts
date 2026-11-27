/** Pure update rules (docs/features/updates.md); the main process does the downloads. */
export { compareVersions, isVersion, versionOfTag } from './version'
export {
  cleanHash,
  compareProgram,
  INSTALLER_HASH_FILE,
  installerFileName,
  releaseAssetNames,
  releaseAssetProblems,
  SCREEN_MANIFEST,
  screenFileName,
  shortHash,
  type ProgramCompare
} from './releaseFiles'
export { fitsProgram, type ProgramId, type ProgramNeeds } from './program'
export {
  manifestProblem,
  MAX_SCREEN_PACKAGE_BYTES,
  newerScreenReleases,
  parseManifest,
  screenCandidates,
  screenFoldersToKeep,
  type ManifestProblem,
  type ReleaseAsset,
  type ScreenFolder,
  type ScreenManifest,
  type ScreenRelease
} from './screenPackage'
export { summarizeUpdates, updateIsReady, type UpdateSummary } from './summary'
