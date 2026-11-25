import type {
  DroppedFile,
  NavigateDirection,
  PickedTextFile,
  WindowControlsColors
} from '@shared/ipc'
import type {
  AppData,
  LegacyImportResult,
  SapStatementBatch,
  SapStatementFile
} from '@shared/types'
import { flushNow } from '../persistence'
import { useAppStore } from '../store'
import { reloadFromDisk, storeApi } from './dataActions'

/**
 * OS features for screens (data folder, backups, clipboard, files). Screens
 * call these instead of the API so pending saves are flushed first where the
 * result depends on what is on disk.
 */

export async function openDataFolder(): Promise<void> {
  await storeApi().openDataFolder()
}

/**
 * Lets the user pick a new data folder. If that folder already holds TimeLedger
 * data it is adopted, so the store reloads from disk. Returns false when cancelled.
 */
export async function moveDataFolder(): Promise<boolean> {
  await flushNow()
  const info = await storeApi().chooseDataFolder()
  if (!info) return false
  useAppStore.setState({ systemInfo: info })
  await reloadFromDisk()
  return true
}

/** Copies the data files into a new backup folder; returns its path. */
export async function createBackupNow(): Promise<string> {
  await flushNow()
  return storeApi().createBackup()
}

/** Save dialog for a single-file backup. Returns the path or null if cancelled. */
export async function exportBackupFile(): Promise<string | null> {
  await flushNow()
  return storeApi().exportBackupFile()
}

/** Open dialog for a backup file. Returns its data WITHOUT applying it (use replaceAllData). */
export function importBackupFile(): Promise<AppData | null> {
  return storeApi().importBackupFile()
}

export function readClipboardText(): Promise<string> {
  return storeApi().readClipboardText()
}

export function writeClipboardText(text: string): Promise<void> {
  return storeApi().writeClipboardText(text)
}

/** Save dialog for a text file such as CSV (written as UTF-8 with BOM). */
export function saveTextFile(defaultFileName: string, content: string): Promise<string | null> {
  return storeApi().saveTextFile(defaultFileName, content)
}

/** Open dialog + parse of the old Excel workbook. Not applied. */
export function pickLegacyExcel(): Promise<LegacyImportResult | null> {
  return storeApi().pickLegacyExcel()
}

/** File dialog + parse of the SAP time statement (browser preview: the fictitious example). */
export function pickSapStatement(): Promise<SapStatementFile | null> {
  return storeApi().pickSapStatement()
}

/**
 * Import of old years: many statements chosen in the dialog, or every `.txt`
 * file of a folder, parsed in main (browser preview: the fictitious example).
 */
export function pickSapStatements(): Promise<SapStatementBatch | null> {
  return storeApi().pickSapStatements()
}

export function pickSapStatementFolder(): Promise<SapStatementBatch | null> {
  return storeApi().pickSapStatementFolder()
}

/** Dropped statements of old years, read and parsed like pickSapStatements. */
export function openDroppedSapStatements(files: DroppedFile[]): Promise<SapStatementBatch> {
  return storeApi().openDroppedSapStatements(files)
}

/** Open dialog for text files such as project lists, decoded. null = cancelled. */
export function pickTextFiles(): Promise<PickedTextFile[] | null> {
  return storeApi().pickTextFiles()
}

/** A dropped old Excel workbook, read like pickLegacyExcel. Not applied. */
export function openDroppedLegacyExcel(file: DroppedFile): Promise<LegacyImportResult> {
  return storeApi().openDroppedLegacyExcel(file)
}

/** A dropped SAP time statement, read and parsed like pickSapStatement. */
export function openDroppedSapStatement(file: DroppedFile): Promise<SapStatementFile> {
  return storeApi().openDroppedSapStatement(file)
}

/** Dropped text files (project lists, SAP bookings), decoded like pickTextFiles. */
export function openDroppedTextFiles(files: DroppedFile[]): Promise<PickedTextFile[]> {
  return storeApi().openDroppedTextFiles(files)
}

/** Mouse back / forward buttons on the desktop window. Returns the unsubscribe function. */
export function onWindowNavigate(handler: (direction: NavigateDirection) => void): () => void {
  return storeApi().onNavigate(handler)
}

/** Colours of the desktop window's native minimise / maximise / close buttons (theme). */
export function setWindowControlsColors(colors: WindowControlsColors): Promise<void> {
  return storeApi().setWindowControlsColors(colors)
}
