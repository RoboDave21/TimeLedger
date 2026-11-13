/**
 * Readable error messages. Errors thrown in the main process arrive as
 * "Error invoking remote method 'timeledger:x': Error: <message>"; only
 * <message> is meant for the user.
 */
export function errorMessage(err: unknown): string {
  const text = err instanceof Error ? err.message : String(err)
  const m = /^Error invoking remote method '[^']+': (?:\w*Error: )?([\s\S]*)$/.exec(text)
  return m ? m[1] : text
}
