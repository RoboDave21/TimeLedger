/**
 * Errors when reading a single-file backup ("Import from a backup file") cross
 * the IPC boundary as plain error messages. Like `legacyError.ts`, the message
 * carries a code, so the renderer shows a translated text instead of an English
 * (or raw JSON) error from the main process or the browser.
 */

export type BackupErrorCode = 'notABackup' | 'newerVersion' | 'damaged'

const PREFIX = 'TimeLedgerBackupError:'
const CODES: readonly BackupErrorCode[] = ['notABackup', 'newerVersion', 'damaged']

export function backupErrorMessage(code: BackupErrorCode): string {
  return PREFIX + code
}

/** The code inside an error message (also wrapped by Electron), or null. */
export function backupErrorCode(message: string): BackupErrorCode | null {
  const i = message.indexOf(PREFIX)
  if (i < 0) return null
  const code = message.slice(i + PREFIX.length).trim()
  return CODES.find((c) => code.startsWith(c)) ?? null
}
