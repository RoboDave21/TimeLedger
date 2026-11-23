/** Pure update rules (docs/features/updates.md); the main process does the downloads. */
export { compareVersions, isVersion, versionOfTag } from './version'
export {
  decideReleaseKind,
  INSTALLER_HASH_FILE,
  SCREEN_MANIFEST,
  screenFileName,
  type ReleaseKind,
  type ReleaseKindInput
} from './releaseFiles'
export {
  manifestProblem,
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
