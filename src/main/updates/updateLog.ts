/**
 * A short log of every update step: `<userData>/update.log` (started over once
 * it passes 200 KB). Anything that looks like a GitHub key is cut out first, so
 * the log can be sent along when something goes wrong. Logging never stops the app.
 */
import { appendFileSync, existsSync, statSync, unlinkSync } from 'node:fs'
import { join } from 'node:path'

const MAX_BYTES = 200_000
let file = ''

export function initUpdateLog(userDataDir: string): void {
  file = join(userDataDir, 'update.log')
}

/** "github_pat_abc..." -> "github_pat_…", "ghp_abc..." -> "ghp_…". */
export function redactKeys(text: string): string {
  return text.replace(/(github_pat_|gh[a-z]_)[A-Za-z0-9_]+/g, '$1…')
}

export function logUpdate(message: unknown): void {
  if (!file) return
  try {
    const text = message instanceof Error ? (message.stack ?? message.message) : String(message)
    if (existsSync(file) && statSync(file).size > MAX_BYTES) unlinkSync(file)
    appendFileSync(file, `${new Date().toISOString()} ${redactKeys(text)}\n`)
  } catch {
    // Logging never stops the app.
  }
}
