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

/** Validates a parsed backup file and returns its data (completed with defaults). Throws a readable error. */
export function parseBackupFile(value: unknown, today: IsoDate): AppData {
  if (!isPlainObject(value) || value.app !== 'TimeLedger' || !isPlainObject(value.data)) {
    throw new Error('This file is not a TimeLedger backup.')
  }
  const version = value.formatVersion
  if (typeof version !== 'number' || !Number.isInteger(version) || version < 1) {
    throw new Error('The backup file has no valid format version.')
  }
  if (version > DATA_FORMAT_VERSION) {
    throw new Error(
      `The backup was written by a newer TimeLedger version (data format ${version}). Please update TimeLedger.`
    )
  }
  // Version 1 is the only format so far; older formats would be migrated here.
  const raw = value.data as RawAppData
  if (raw.days !== undefined && !isPlainObject(raw.days)) {
    throw new Error('The backup file is damaged (days).')
  }
  return normalizeAppData(raw, today)
}
