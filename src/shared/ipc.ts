import type { AppData, DocName, DocTypes, LegacyImportResult, YearDays } from './types'

/**
 * The contract between the renderer (UI) and the main process (files, dialogs).
 * The renderer calls these as `window.timeledger.<method>()`.
 *
 * To add a method: 1) add it here, 2) implement it in src/main/ipc/,
 * 3) expose it in src/preload/index.ts. Nothing else needs to change.
 */

export interface SystemInfo {
  appVersion: string
  /** Folder that holds all JSON data files. */
  dataDir: string
  /** True when running via `npm run dev`. */
  isDev: boolean
}

export interface TimeLedgerApi {
  /** Reads every data file. Missing files are returned as defaults. */
  loadAll(): Promise<AppData>
  /** Replaces one named document (settings, projects, ...). */
  saveDoc<K extends DocName>(name: K, value: DocTypes[K]): Promise<void>
  /** Replaces all day entries of one year ("2026"). */
  saveDays(year: string, days: YearDays): Promise<void>

  getSystemInfo(): Promise<SystemInfo>
  /** Opens the data folder in the file explorer. */
  openDataFolder(): Promise<void>
  /** Lets the user pick a new data folder and moves the data there. null = cancelled. */
  chooseDataFolder(): Promise<SystemInfo | null>
  /** Copies all data files into a timestamped backup folder. Returns its path. */
  createBackup(): Promise<string>
  /** Save dialog: writes all data into one JSON file. Returns the path or null if cancelled. */
  exportBackupFile(): Promise<string | null>
  /** Open dialog: reads a file written by exportBackupFile. null = cancelled. Does not apply it. */
  importBackupFile(): Promise<AppData | null>

  readClipboardText(): Promise<string>
  writeClipboardText(text: string): Promise<void>
  /** Save dialog for a text file (e.g. CSV). Returns the path or null if cancelled. */
  saveTextFile(defaultFileName: string, content: string): Promise<string | null>

  /** Open dialog + parse the legacy Excel workbook. null = cancelled. Does not apply it. */
  pickLegacyExcel(): Promise<LegacyImportResult | null>
}

/** IPC channel name for an API method. */
export function channelFor(method: keyof TimeLedgerApi): string {
  return `timeledger:${method}`
}

/** All API method names; used by preload and main to wire the channels. */
export const API_METHODS: (keyof TimeLedgerApi)[] = [
  'loadAll',
  'saveDoc',
  'saveDays',
  'getSystemInfo',
  'openDataFolder',
  'chooseDataFolder',
  'createBackup',
  'exportBackupFile',
  'importBackupFile',
  'readClipboardText',
  'writeClipboardText',
  'saveTextFile',
  'pickLegacyExcel'
]
