import { stat } from 'node:fs/promises'
import { join } from 'node:path'
import { docProblem, yearProblem } from '@shared/dataCheck'
import { DOC_NAMES } from '@shared/ipc'
import type { DataFileProblem, SaveChanges, SaveOptions } from '@shared/saving'
import {
  DATA_FORMAT_VERSION,
  type AppData,
  type DocName,
  type DocTypes,
  type IsoDate,
  type YearDays
} from '@shared/types'
import { daysFile, docFile, hasAppData, listDayYears, saveOrder } from './dataFiles'
import { noteFile } from './diskStamps'
import { jsonText, readJsonFile, type CorruptFileListener } from './jsonFile'
import { checkAndMigrate, META_FILE, readFormatVersion, writeMeta } from './migrate'
import { normalizeAppData, type RawAppData } from './normalize'
import { finishJournal, writeBatch, type BatchFile } from './saveBatch'

/**
 * Loading and saving the data folder. All functions take the folder path, so
 * they can be tested without Electron. File layout: docs/features/data-storage.md.
 */

export { daysFile, docFile, hasAppData, listDayYears, listFiles } from './dataFiles'

/** Called for a data file that fails the data check (it is loaded anyway). */
export type DataProblemListener = (problem: DataFileProblem) => void

/** Reads one data file, remembers it for "changed on disk?" and checks it. */
async function readChecked(
  file: string,
  name: string,
  check: (value: unknown) => string | null,
  onCorrupt?: CorruptFileListener,
  onProblem?: DataProblemListener
): Promise<unknown> {
  const read = await readJsonFile(file, onCorrupt)
  if (!read) return undefined
  await noteFile(file, read.text)
  // The owner's own folder is never refused for this: the file is used as before
  // the check existed, and the problem is reported (notice, backup before saving).
  const place = check(read.value)
  if (place) onProblem?.({ file: name, place })
  return read.value
}

/**
 * Reads the whole data folder. Missing documents come from the defaults.
 * Throws NewerDataFormatError for data written by a newer app version. A file
 * that does not pass the data check is loaded anyway and passed to `onProblem`
 * (unreadable JSON is moved aside by `onCorrupt`'s handling, as before).
 */
export async function loadAll(
  dataDir: string,
  today: IsoDate,
  onCorrupt?: CorruptFileListener,
  onProblem?: DataProblemListener
): Promise<AppData> {
  const version = await readFormatVersion(dataDir)
  await checkAndMigrate(dataDir, version)
  // A change cut off after its journal was written is finished first.
  await finishJournal(dataDir)

  const raw: RawAppData = { days: {} }
  for (const name of DOC_NAMES) {
    raw[name] = await readChecked(
      docFile(dataDir, name),
      `${name}.json`,
      (v) => docProblem(name, v, [`${name}.json`]),
      onCorrupt,
      onProblem
    )
  }
  for (const year of await listDayYears(dataDir)) {
    const name = `days-${year}.json`
    const days = await readChecked(
      daysFile(dataDir, year),
      name,
      (v) => yearProblem(year, v, [name]),
      onCorrupt,
      onProblem
    )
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

async function ensureMeta(dataDir: string): Promise<void> {
  if (!(await metaExists(dataDir))) await writeMeta(dataDir)
}

/** The files of one change, in save order. A year without any entry removes its file. */
export function changeFiles(changes: SaveChanges): BatchFile[] {
  const files: BatchFile[] = []
  for (const [name, value] of Object.entries(changes.docs))
    if (value !== undefined) files.push({ name: `${name}.json`, text: jsonText(value) })
  for (const [year, days] of Object.entries(changes.days))
    files.push({
      name: `days-${year}.json`,
      text: Object.keys(days).length === 0 ? null : jsonText(days)
    })
  return files.sort((a, b) => saveOrder(a.name, b.name))
}

/** Saves one change (several documents and years) as one batch (see saveBatch.ts). */
export async function saveChanges(
  dataDir: string,
  changes: SaveChanges,
  options: SaveOptions = {}
): Promise<void> {
  const files = changeFiles(changes)
  if (files.length === 0) return
  // The format marker comes first, so data never lies in a folder without it.
  if (files.some((f) => f.text !== null)) await ensureMeta(dataDir)
  await writeBatch(dataDir, files, options)
}

export function saveDoc<K extends DocName>(
  dataDir: string,
  name: K,
  value: DocTypes[K]
): Promise<void> {
  return saveChanges(dataDir, { docs: { [name]: value }, days: {} })
}

/** Writes days-<year>.json; a year without any entry removes the file instead. */
export function saveDays(dataDir: string, year: string, days: YearDays): Promise<void> {
  return saveChanges(dataDir, { docs: {}, days: { [year]: days } })
}
