import type { SapStatementReadErrorCode } from '../../types'

/**
 * Errors of reading a statement file cross the IPC boundary as plain error
 * messages carrying a code, so the screen shows them in the UI language (the
 * same pattern as legacyError.ts).
 */

const PREFIX = 'TimeLedgerSapStatementError:'
const CODES: readonly SapStatementReadErrorCode[] = ['unreadableFile']

export function sapStatementErrorMessage(code: SapStatementReadErrorCode): string {
  return PREFIX + code
}

/** The code inside an error message (also wrapped by Electron), or null. */
export function sapStatementErrorCode(message: string): SapStatementReadErrorCode | null {
  const i = message.indexOf(PREFIX)
  if (i < 0) return null
  const code = message.slice(i + PREFIX.length).trim()
  return CODES.find((c) => code.startsWith(c)) ?? null
}
