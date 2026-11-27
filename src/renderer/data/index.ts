/**
 * The renderer data layer: everything a screen needs comes from here
 * (`import { useDayComputed, setIntervals } from '@renderer/data'`).
 * See docs/features/app-store.md.
 */
export * from './actions'
export * from './derived'
export { useAppStore, getData } from './store'
export type { AppState, LoadStatus, SaveState } from './store'
export { storageErrorText } from './errors'
export { undo, redo, batch, useHistoryStore, MAX_HISTORY, type UndoLabel } from './history'
export { flushNow, keepMyVersion, SAVE_DELAY_MS } from './persistence'
export {
  closeAnyway,
  closeRescue,
  closeRetry,
  keepWorking,
  useCloseGuard,
  type ClosePhase
} from './closeGuard'
export { isBrowserPreview } from './api'
export { errorMessage, UserError } from './errors'
export {
  checkForUpdatesNow,
  reportScreenReady,
  restartForUpdate,
  setAutoUpdateCheck,
  useUpdateState,
  watchUpdates
} from './updates'
