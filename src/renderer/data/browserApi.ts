import { todayIso } from '@shared/calendar'
import { defaultAppData } from '@shared/defaults'
import { createDemoData, demoLegacyImport, demoSapStatementText } from '@shared/demo'
import { backupErrorMessage, parseSapStatement } from '@shared/importers'
import { migrateDataToSubPositions, normalizeSubPositionSettings } from '@shared/projects'
import type { SystemInfo, TimeLedgerApi } from '@shared/ipc'
import { DATA_FORMAT_VERSION, type AppData, type UpdateState } from '@shared/types'
import {
  downloadText,
  pickTextFile,
  pickTextFiles,
  readDroppedStatement,
  readDroppedTextFiles
} from './browserFiles'

/**
 * Stand-in for the main process in the browser preview (`npm run dev:web`).
 * Holds AppData in memory, seeded with fictitious demo data, and keeps it in
 * localStorage so edits survive a reload. Open the page with `?reset` to start
 * over with fresh demo data.
 */

const STORAGE_KEY = 'timeledger.preview'

interface StoredPreview {
  formatVersion: number
  data: AppData
}

function loadOrSeed(): AppData {
  const reset = new URLSearchParams(window.location.search).has('reset')
  if (!reset) {
    try {
      const stored = JSON.parse(
        window.localStorage.getItem(STORAGE_KEY) ?? 'null'
      ) as StoredPreview | null
      // Spread over the defaults: documents added later (weekAllocations) get their default.
      if (stored?.formatVersion === DATA_FORMAT_VERSION && stored.data?.settings)
        return withDefaults(stored.data)
      // Older preview data is converted like a data folder (format 1 -> 2: sub-positions).
      if (stored?.formatVersion === 1 && stored.data?.settings) {
        const data = migrateDataToSubPositions(withDefaults(stored.data))
        persist(data)
        return data
      }
    } catch {
      // Unreadable preview data: fall through and seed again.
    }
  }
  const data = createDemoData(todayIso())
  persist(data)
  return data
}

function persist(data: AppData): void {
  try {
    const stored: StoredPreview = { formatVersion: DATA_FORMAT_VERSION, data }
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(stored))
  } catch (err) {
    console.warn('[preview] could not store data in localStorage', err)
  }
}

/**
 * Documents and time-rule settings added in later versions get their default
 * (the desktop app deep-merges all settings in main, see storage/normalize.ts).
 */
function withDefaults(data: Partial<AppData>): AppData {
  const defaults = defaultAppData(todayIso())
  const merged = { ...defaults, ...data }
  const settings = { ...defaults.settings, ...data.settings }
  settings.timeRules = { ...defaults.settings.timeRules, ...settings.timeRules }
  settings.flextime = { ...defaults.settings.flextime, ...settings.flextime }
  settings.subPositions = normalizeSubPositionSettings(data.settings?.subPositions)
  return { ...merged, settings }
}

/** Deep copy so the store never shares objects with the fake "disk". */
function copy<T>(value: T): T {
  return structuredClone(value)
}

/** Minimal check of a backup file; the desktop app validates more thoroughly in main. */
function parseBackup(text: string): AppData {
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
function noUpdates(): UpdateState {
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

export function createBrowserApi(): TimeLedgerApi {
  let disk = loadOrSeed()
  const info: SystemInfo = {
    appVersion: 'preview',
    dataDir: '(browser preview - demo data)',
    isDev: true
  }

  return {
    loadAll: async () => copy(disk),
    saveDoc: async (name, value) => {
      disk = { ...disk, [name]: copy(value) }
      persist(disk)
    },
    saveDays: async (year, days) => {
      const next = { ...disk.days }
      if (Object.keys(days).length === 0) delete next[year]
      else next[year] = copy(days)
      disk = { ...disk, days: next }
      persist(disk)
    },

    getSystemInfo: async () => ({ ...info }),
    openDataFolder: async () => undefined,
    chooseDataFolder: async () => null,
    createBackup: async () => '(backups are not available in the browser preview)',
    exportBackupFile: async () => {
      const fileName = `TimeLedger-backup-${todayIso()}.json`
      const file = {
        app: 'TimeLedger',
        formatVersion: DATA_FORMAT_VERSION,
        exportedAt: new Date().toISOString(),
        data: disk
      }
      downloadText(fileName, JSON.stringify(file, null, 2), 'application/json')
      return fileName
    },
    importBackupFile: async () => {
      const text = await pickTextFile('.json,application/json')
      return text === null ? null : parseBackup(text)
    },

    readClipboardText: () => navigator.clipboard.readText(),
    writeClipboardText: (text) => navigator.clipboard.writeText(text),
    saveTextFile: async (defaultFileName, content) => {
      downloadText(defaultFileName, '﻿' + content, 'text/plain;charset=utf-8')
      return defaultFileName
    },

    // No file dialog in the browser: a fictitious workbook built against the current data.
    pickLegacyExcel: async () => demoLegacyImport(disk, todayIso()),
    // No file dialog either: the fictitious example statement of last month, parsed like main does.
    pickSapStatement: async () => ({
      fileName: 'Zeitnachweisliste-Beispiel.txt',
      statement: parseSapStatement(demoSapStatementText(todayIso()))
    }),
    // The browser's own file picker; decoded like main does.
    pickTextFiles: () => pickTextFiles('.txt,.xls,text/plain'),
    // Dropped files: read here and parsed like main does. The browser cannot read a
    // workbook (exceljs runs in main), so a dropped .xlsx gives the fictitious one.
    openDroppedLegacyExcel: async (file) => ({
      ...demoLegacyImport(disk, todayIso()),
      fileName: file.name
    }),
    openDroppedSapStatement: (file) => readDroppedStatement(file),
    openDroppedTextFiles: (files) => readDroppedTextFiles(files),
    // No window controls of our own in the browser.
    setWindowControlsColors: async () => undefined,
    // No window close to wait for; persistence also listens to beforeunload.
    onBeforeClose: () => () => undefined,
    // No window: the mouse buttons are caught in the page itself (app/navInput.ts).
    onNavigate: () => () => undefined,
    // No updates in the browser: a new version comes with the next page load.
    getUpdateState: async () => noUpdates(),
    checkForUpdates: async () => noUpdates(),
    setUpdatePrefs: async () => noUpdates(),
    restartForUpdate: async () => false,
    reportScreenReady: () => undefined,
    onUpdateState: () => () => undefined
  }
}
