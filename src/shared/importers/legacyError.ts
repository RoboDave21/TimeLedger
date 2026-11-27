import type { LegacyReadErrorCode } from '../types'

/**
 * Errors of the old-workbook reader cross the IPC boundary as plain error
 * messages. The message carries a code, so the renderer can show it in the UI
 * language instead of an English text from the main process.
 */

const PREFIX = 'TimeLedgerLegacyError:'
const CODES: readonly LegacyReadErrorCode[] = ['notAWorkbook', 'noHoursSheet', 'tooLarge']

export function legacyErrorMessage(code: LegacyReadErrorCode): string {
  return PREFIX + code
}

/** The code inside an error message (also wrapped by Electron), or null. */
export function legacyErrorCode(message: string): LegacyReadErrorCode | null {
  const i = message.indexOf(PREFIX)
  if (i < 0) return null
  const code = message.slice(i + PREFIX.length).trim()
  return CODES.find((c) => code.startsWith(c)) ?? null
}
