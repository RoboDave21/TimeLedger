/** Saving and the data folder: shared types and error codes. See docs/features/data-storage.md. */
export {
  readStorageError,
  storageError,
  storageErrorMessage,
  type StorageErrorCode,
  type StorageErrorInfo,
  type StorageErrorParams
} from './storageError'
export type {
  CloseAnswer,
  DataFileProblem,
  FolderSwitch,
  SaveChanges,
  SaveOptions
} from './types'
