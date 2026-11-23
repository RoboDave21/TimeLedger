import { app } from 'electron'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

/**
 * Where updates come from (docs/features/updates.md). Both layers come from the
 * PRIVATE repository below, read with a read-only key that only the GitHub
 * Actions release build writes into the program (`out/update-key.json`, never
 * in Git, never logged). Without it nothing is checked.
 */

export const OWNER = 'RoboDave21'
export const REPO = 'timeledger-releases'

const GITHUB_API = 'https://api.github.com'

/**
 * A local stand-in for GitHub (a small test server), only in an unpacked build:
 * TL_UPDATE_API=http://127.0.0.1:<port>. Never in an installed copy.
 */
export const TEST_FEED = (!app.isPackaged && process.env['TL_UPDATE_API']) || ''

export const API = TEST_FEED || GITHUB_API
export const REPO_API = `${API}/repos/${OWNER}/${REPO}`

/** A page that does not report ready within this time counts as broken. */
export const READY_MS = 20_000

let cachedKey: string | null = null

/** The read-only key of this build ('' in every local build). */
export function updateKey(): string {
  if (cachedKey !== null) return cachedKey
  try {
    // out/main/index.js -> out/update-key.json (inside app.asar in the installed program)
    const raw = JSON.parse(readFileSync(join(__dirname, '..', 'update-key.json'), 'utf8')) as {
      key?: unknown
    }
    cachedKey = typeof raw.key === 'string' ? raw.key : ''
  } catch {
    cachedKey = ''
  }
  return cachedKey
}

/** Updates are set up in this copy: a key, or the local test feed. */
export function updatesEnabled(): boolean {
  return !!updateKey() || !!TEST_FEED
}
