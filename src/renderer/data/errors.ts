import { readStorageError } from '@shared/saving'
import { currentT, translate, type MessageKey, type MessageParams } from '@renderer/i18n'

/**
 * An input error the user can cause (e.g. an interval that ends before it
 * starts). Carries a dictionary key, so `errorMessage` shows it in the UI
 * language; `message` is the English text (logs, tests).
 */
export class UserError extends Error {
  constructor(
    readonly key: MessageKey,
    readonly params?: MessageParams
  ) {
    super(translate('en', key, params))
    this.name = 'UserError'
  }
}

/**
 * Readable error messages. A UserError is shown in the UI language. Errors
 * thrown in the main process arrive as "Error invoking remote method
 * 'timeledger:x': Error: <message>"; only <message> is meant for the user.
 */
export function errorMessage(err: unknown): string {
  if (err instanceof UserError) return currentT()(err.key, err.params)
  const text = err instanceof Error ? err.message : String(err)
  const storage = storageErrorText(text)
  if (storage) return storage
  const m = /^Error invoking remote method '[^']+': (?:\w*Error: )?([\s\S]*)$/.exec(text)
  return m ? m[1] : text
}

/**
 * The translated text of a coded data-folder error (@shared/saving), or null.
 * A file that cannot be read at all (no place) has its own sentence.
 */
export function storageErrorText(message: string): string | null {
  const info = readStorageError(message)
  if (!info) return null
  const code =
    info.code === 'targetInvalid' && !info.params.place ? 'targetUnreadable' : info.code
  return currentT()(`saving.errors.${code}`, info.params)
}
