import { copyFile, mkdir, readdir, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { hasAppData, listFiles } from './dataFiles'
import { renameWithRetry } from './jsonFile'
import { fileTimestamp, parseFileTimestamp } from './timestamp'

/**
 * Backups inside the data folder: <dataDir>/backups/<YYYY-MM-DD_HHmmss>/ holds
 * a copy of every *.json file. One is made automatically at startup (at most
 * every 20 hours) and the newest 14 are kept. A backup is complete or not
 * there at all: it is copied into a folder ".incomplete-<name>" (which never
 * counts as a backup) and renamed to its name only when every file is in.
 */

export const BACKUP_DIR = 'backups'
export const AUTO_BACKUP_MIN_AGE_MS = 20 * 60 * 60 * 1000
export const BACKUPS_TO_KEEP = 14

/**
 * Copies all *.json files of the data folder into a new backup folder; returns its path.
 * A `prefix` before the timestamp (e.g. "before-format-2_") keeps the folder out of
 * the automatic pruning, which only knows names starting with a timestamp.
 */
export async function createBackup(
  dataDir: string,
  now: Date = new Date(),
  prefix = ''
): Promise<string> {
  const root = join(dataDir, BACKUP_DIR)
  await mkdir(root, { recursive: true })
  const existing = new Set(await listFiles(root))
  // Two backups in the same second get a suffix instead of overwriting each other.
  const base = `${prefix}${fileTimestamp(now)}`
  let name = base
  for (let i = 2; existing.has(name); i++) name = `${base}-${i}`
  const target = join(root, name)
  const temp = join(root, `.incomplete-${name}`)
  try {
    await rm(temp, { recursive: true, force: true })
    await mkdir(temp)
    for (const file of await listFiles(dataDir)) {
      if (file.toLowerCase().endsWith('.json'))
        await copyFile(join(dataDir, file), join(temp, file))
    }
    await renameWithRetry(temp, target)
  } catch (err) {
    await rm(temp, { recursive: true, force: true }).catch(() => undefined)
    throw err
  }
  return target
}

/** Complete backup folder names, oldest first (only names written by createBackup). */
export async function listBackups(dataDir: string): Promise<string[]> {
  const root = join(dataDir, BACKUP_DIR)
  let entries
  try {
    entries = await readdir(root, { withFileTypes: true })
  } catch {
    return []
  }
  return entries
    .filter((e) => e.isDirectory() && parseFileTimestamp(e.name) !== undefined)
    .map((e) => e.name)
    .sort()
}

/** Deletes the oldest backup folders so that at most `keep` remain. */
export async function pruneBackups(dataDir: string, keep: number = BACKUPS_TO_KEEP): Promise<void> {
  const names = await listBackups(dataDir)
  for (const name of names.slice(0, Math.max(0, names.length - keep))) {
    await rm(join(dataDir, BACKUP_DIR, name), { recursive: true, force: true })
  }
}

/**
 * Startup backup: only if there is data (any TimeLedger document) and the
 * newest complete backup is older than 20 hours. Returns the new backup path,
 * or null when none was needed.
 */
export async function autoBackup(dataDir: string, now: Date = new Date()): Promise<string | null> {
  if (!(await hasAppData(dataDir))) return null
  const names = await listBackups(dataDir)
  const newest = names.length > 0 ? parseFileTimestamp(names[names.length - 1]) : undefined
  if (newest && now.getTime() - newest.getTime() < AUTO_BACKUP_MIN_AGE_MS) return null
  const path = await createBackup(dataDir, now)
  await pruneBackups(dataDir)
  return path
}
