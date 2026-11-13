import { readdir, stat } from 'node:fs/promises'
import { join } from 'node:path'
import { DOC_NAMES } from '@shared/ipc'
import {
  DATA_FORMAT_VERSION,
  type AppData,
  type DocName,
  type DocTypes,
  type IsoDate,
  type YearDays
} from '@shared/types'
import {
  isErrno,
  readJson,
  removeFile,
  writeJsonAtomic,
  type CorruptFileListener
} from './jsonFile'
import { checkAndMigrate, META_FILE, readFormatVersion, writeMeta } from './migrate'
import { normalizeAppData, type RawAppData } from './normalize'

/**
 * Loading and saving the data folder. All functions take the folder path, so
 * they can be tested without Electron. File layout: docs/features/data-storage.md.
 */

const DAYS_FILE_RE = /^days-(\d{4})\.json$/

export function docFile(dataDir: string, name: DocName): string {
  return join(dataDir, `${name}.json`)
}

export function daysFile(dataDir: string, year: string): string {
  return join(dataDir, `days-${year}.json`)
}

/** File names in a folder; empty when the folder does not exist. */
export async function listFiles(dir: string): Promise<string[]> {
  try {
    return await readdir(dir)
  } catch (err) {
    if (isErrno(err, 'ENOENT')) return []
    throw err
  }
}

/** Years that have a days-<year>.json file, ascending. */
export async function listDayYears(dataDir: string): Promise<string[]> {
  const years: string[] = []
  for (const name of await listFiles(dataDir)) {
    const m = DAYS_FILE_RE.exec(name)
    if (m) years.push(m[1])
  }
  return years.sort()
}

/** True when the folder holds TimeLedger data (settings.json or any days-*.json). */
export async function hasAppData(dir: string): Promise<boolean> {
  const names = await listFiles(dir)
  return names.includes('settings.json') || names.some((n) => DAYS_FILE_RE.test(n))
}

/**
 * Reads the whole data folder. Missing documents come from the defaults.
 * Throws NewerDataFormatError for data written by a newer app version.
 */
export async function loadAll(
  dataDir: string,
  today: IsoDate,
  onCorrupt?: CorruptFileListener
): Promise<AppData> {
  const version = await readFormatVersion(dataDir)
  await checkAndMigrate(dataDir, version)

  const raw: RawAppData = { days: {} }
  for (const name of DOC_NAMES) {
    raw[name] = await readJson(docFile(dataDir, name), onCorrupt)
  }
  for (const year of await listDayYears(dataDir)) {
    const days = await readJson(daysFile(dataDir, year), onCorrupt)
    if (days !== undefined) raw.days![year] = days
  }
  const data = normalizeAppData(raw, today)

  // Record the format once there is data (an empty folder stays untouched).
  if (version < DATA_FORMAT_VERSION || !(await metaExists(dataDir))) {
    if (await hasAppData(dataDir)) await writeMeta(dataDir)
  }
  return data
}

async function metaExists(dataDir: string): Promise<boolean> {
  try {
    await stat(join(dataDir, META_FILE))
    return true
  } catch {
    return false
  }
}

export async function saveDoc<K extends DocName>(
  dataDir: string,
  name: K,
  value: DocTypes[K]
): Promise<void> {
  await writeJsonAtomic(docFile(dataDir, name), value)
  await ensureMeta(dataDir)
}

/** Writes days-<year>.json; a year without any entry removes the file instead. */
export async function saveDays(dataDir: string, year: string, days: YearDays): Promise<void> {
  if (Object.keys(days).length === 0) {
    await removeFile(daysFile(dataDir, year))
    return
  }
  await writeJsonAtomic(daysFile(dataDir, year), days)
  await ensureMeta(dataDir)
}

async function ensureMeta(dataDir: string): Promise<void> {
  if (!(await metaExists(dataDir))) await writeMeta(dataDir)
}
