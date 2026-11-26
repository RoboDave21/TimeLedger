import { repairBookingRecords } from '@shared/booking'
import { todayIso } from '@shared/calendar'
import { defaultAppData } from '@shared/defaults'
import { backupErrorMessage } from '@shared/importers'
import { migrateDataToSubPositions, normalizeSubPositionSettings } from '@shared/projects'
import { DATA_FORMAT_VERSION, type AppData, type UpdateState } from '@shared/types'

/**
 * Data helpers of the browser preview (browserApi.ts): documents and settings
 * added later get their defaults, a backup file is checked, and the browser
 * has no updates.
 */

/**
 * Documents and time-rule settings added in later versions get their default
 * (the desktop app deep-merges all settings in main, see storage/normalize.ts).
 */
export function withDefaults(data: Partial<AppData>): AppData {
  const defaults = defaultAppData(todayIso())
  const merged = { ...defaults, ...data }
  const settings = { ...defaults.settings, ...data.settings }
  settings.timeRules = { ...defaults.settings.timeRules, ...settings.timeRules }
  settings.flextime = { ...defaults.settings.flextime, ...settings.flextime }
  settings.subPositions = normalizeSubPositionSettings(data.settings?.subPositions)
  // Like the desktop app on load: the import's "correction twins" of up to 0.5.0 go.
  const bookings = { ...merged.bookings, records: repairBookingRecords(merged.bookings.records) }
  return { ...merged, settings, bookings }
}

/** Minimal check of a backup file; the desktop app validates more thoroughly in main. */
export function parseBackup(text: string): AppData {
  let file: { app?: unknown; formatVersion?: unknown; data?: Partial<AppData> } | null
  try {
    file = JSON.parse(text.replace(/^\uFEFF/, '')) as typeof file
  } catch {
    throw new Error(backupErrorMessage('notABackup'))
  }
  if (file?.app !== 'TimeLedger' || typeof file.data !== 'object' || file.data === null) {
    throw new Error(backupErrorMessage('notABackup'))
  }
  if (typeof file.formatVersion !== 'number') throw new Error(backupErrorMessage('damaged'))
  if (file.formatVersion > DATA_FORMAT_VERSION) {
    throw new Error(backupErrorMessage('newerVersion'))
  }
  const data = withDefaults(file.data)
  return file.formatVersion < 2 ? migrateDataToSubPositions(data) : data
}

/** The browser has no updates (Settings > Updates shows the category greyed). */
export function noUpdates(): UpdateState {
  const off = { status: 'off' as const, version: '' }
  return {
    enabled: false,
    app: off,
    screen: off,
    appVersion: 'preview',
    screenVersion: '',
    checking: false,
    lastCheck: 0,
    autoCheck: true
  }
}
