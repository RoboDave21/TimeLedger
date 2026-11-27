import { appDataProblem } from '@shared/dataCheck'
import { backupErrorMessage } from '@shared/importers'
import { migrateDataToSubPositions } from '@shared/projects'
import { DATA_FORMAT_VERSION, type AppData, type IsoDate } from '@shared/types'
import { isPlainObject, normalizeAppData, type RawAppData } from './normalize'

/**
 * The single-file backup written by "Export backup" and read by "Import backup":
 * { app: 'TimeLedger', formatVersion, exportedAt, data }. Pure: no file access.
 */

export interface BackupFile {
  app: 'TimeLedger'
  formatVersion: number
  /** ISO timestamp. */
  exportedAt: string
  data: AppData
}

export function buildBackupFile(data: AppData, now: Date = new Date()): BackupFile {
  return {
    app: 'TimeLedger',
    formatVersion: DATA_FORMAT_VERSION,
    exportedAt: now.toISOString(),
    data
  }
}

/**
 * Validates a parsed backup file and returns its data (completed with defaults).
 * Every part that is there must pass the shared data check (@shared/dataCheck);
 * otherwise the whole file is refused with the place of the first problem.
 * Throws an error carrying a code (`backupErrorMessage`) the UI translates.
 */
export function parseBackupFile(value: unknown, today: IsoDate): AppData {
  if (!isPlainObject(value) || value.app !== 'TimeLedger' || !isPlainObject(value.data)) {
    throw new Error(backupErrorMessage('notABackup'))
  }
  const version = value.formatVersion
  if (typeof version !== 'number' || !Number.isInteger(version) || version < 1) {
    throw new Error(backupErrorMessage('damaged'))
  }
  if (version > DATA_FORMAT_VERSION) {
    throw new Error(backupErrorMessage('newerVersion'))
  }
  const raw = value.data as RawAppData
  const problem = appDataProblem(raw)
  if (problem) throw new Error(backupErrorMessage('invalid', problem))
  const data = normalizeAppData(raw, today)
  // Format 1 -> 2: the same conversion as the data folder (migrate.ts).
  return version < 2 ? migrateDataToSubPositions(data) : data
}
