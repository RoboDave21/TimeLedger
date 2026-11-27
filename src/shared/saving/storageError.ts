/**
 * Errors of the data folder (loading, saving, choosing another folder) cross
 * the IPC boundary as plain error messages. Like `backupError.ts`, the message
 * carries a code and its values, so the renderer shows a translated text
 * (`saving.errors.<code>`) instead of an English error from the main process.
 */

export type StorageErrorCode =
  /** <userData>/config.json cannot be read; `path` = that file. */
  | 'pointerDamaged'
  /** The configured data folder does not exist (drive missing, not synced yet); `path`. */
  | 'folderMissing'
  /** The data folder disappeared while the app was running; `path`. */
  | 'folderGone'
  /** Files changed on disk since TimeLedger read them (another PC, OneDrive); `files`, `copies`. */
  | 'conflict'
  /** Choosing a folder: written by a newer TimeLedger. */
  | 'targetNewer'
  /** Choosing a folder: a TimeLedger file there cannot be read or is invalid; `file`, `place`. */
  | 'targetInvalid'
  /** Choosing a folder: some TimeLedger files, but not a complete data folder (no meta.json). */
  | 'targetPartial'
  /** Choosing a folder: it holds other files and no TimeLedger data. */
  | 'targetForeign'

export type StorageErrorParams = Record<string, string>

export interface StorageErrorInfo {
  code: StorageErrorCode
  params: StorageErrorParams
}

const PREFIX = 'TimeLedgerStorageError:'

export function storageErrorMessage(
  code: StorageErrorCode,
  params: StorageErrorParams = {}
): string {
  return `${PREFIX}${code}${JSON.stringify(params)}`
}

/** An Error whose message carries the code (thrown in main, read in the renderer). */
export function storageError(code: StorageErrorCode, params: StorageErrorParams = {}): Error {
  const err = new Error(storageErrorMessage(code, params))
  err.name = 'StorageError'
  return err
}

/** The code and values inside an error message (also when Electron wrapped it), or null. */
export function readStorageError(message: string): StorageErrorInfo | null {
  const i = message.indexOf(PREFIX)
  if (i < 0) return null
  const m = /^(\w+)(\{[\s\S]*\})?/.exec(message.slice(i + PREFIX.length))
  if (!m) return null
  let params: StorageErrorParams = {}
  try {
    params = m[2] ? (JSON.parse(m[2]) as StorageErrorParams) : {}
  } catch {
    params = {}
  }
  return { code: m[1] as StorageErrorCode, params }
}
