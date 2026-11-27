import { todayIso } from '@shared/calendar'
import {
  createDemoData,
  demoLegacyImport,
  demoSapBookingsHistoryFiles,
  demoSapHistoryFiles,
  demoSapStatementText
} from '@shared/demo'
import { parseSapStatement } from '@shared/importers'
import { migrateDataToSubPositions } from '@shared/projects'
import type { SystemInfo, TimeLedgerApi } from '@shared/ipc'
import { DATA_FORMAT_VERSION, type AppData } from '@shared/types'
import { noUpdates, parseBackup, withDefaults } from './browserData'
import {
  downloadText,
  pickTextFile,
  pickTextFiles,
  readDroppedStatement,
  readDroppedStatements,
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

/** Deep copy so the store never shares objects with the fake "disk". */
function copy<T>(value: T): T {
  return structuredClone(value)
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
    // One change at once, like the desktop app's batch.
    saveChanges: async (changes) => {
      const next = { ...disk.days }
      for (const [year, days] of Object.entries(changes.days)) {
        if (Object.keys(days).length === 0) delete next[year]
        else next[year] = copy(days)
      }
      disk = { ...disk, ...copy(changes.docs), days: next }
      persist(disk)
    },

    getSystemInfo: async () => ({ ...info }),
    openDataFolder: async () => undefined,
    chooseDataFolder: async () => null,
    createBackup: async () => '(backups are not available in the browser preview)',
    // The data in memory (like the desktop app), not the stored copy.
    exportBackupFile: async (data, fileName) => {
      const file = {
        app: 'TimeLedger',
        formatVersion: DATA_FORMAT_VERSION,
        exportedAt: new Date().toISOString(),
        data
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
    // Old years: no dialog either - fictitious statements of three old years, parsed like main does.
    pickSapStatements: async () => ({ files: demoSapHistoryFiles(todayIso()), unreadable: [] }),
    pickSapStatementFolder: async () => ({
      files: demoSapHistoryFiles(todayIso()),
      unreadable: []
    }),
    // The browser's own file picker; decoded like main does. With `?demoBookings` in the
    // address: fictitious SAP booked-hours files of old years instead (one per week).
    pickTextFiles: async () =>
      new URLSearchParams(location.search).has('demoBookings')
        ? demoSapBookingsHistoryFiles(todayIso())
        : pickTextFiles('.txt,.xls,text/plain'),
    // Dropped files: read here and parsed like main does. The browser cannot read a
    // workbook (exceljs runs in main), so a dropped .xlsx gives the fictitious one.
    openDroppedLegacyExcel: async (file) => ({
      ...demoLegacyImport(disk, todayIso()),
      fileName: file.name
    }),
    openDroppedSapStatement: (file) => readDroppedStatement(file),
    openDroppedSapStatements: (files) => readDroppedStatements(files),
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
