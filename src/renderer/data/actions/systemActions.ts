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
import { UserError } from '../errors'
import { flushNow } from '../persistence'
import { getData } from '../store'
import { applyFolderSwitch, initStore, storeApi } from './dataActions'

/**
 * OS features for screens (data folder, backups, clipboard, files). Screens
 * call these instead of the API. What copies the data folder (a backup, a
 * move) saves first and refuses when saving fails - the copy would miss the
 * latest changes. "Export everything" writes the data in memory instead, so it
 * works (and rescues the changes) even then.
 */

export async function openDataFolder(): Promise<void> {
  await storeApi().openDataFolder()
}

/**
 * Lets the user pick a new data folder. Main checks and loads it first; a
 * folder with TimeLedger data is adopted, an empty one gets a copy of ours,
 * anything else is refused (an error, nothing changes). Returns false when
 * cancelled. Refuses while saving fails.
 */
export async function moveDataFolder(): Promise<boolean> {
  if (!(await flushNow())) throw new UserError('saving.refused.move')
  const result = await storeApi().chooseDataFolder()
  if (!result) return false
  applyFolderSwitch(result)
  return true
}

/**
 * The load error screen's "Choose another folder...": the folder could not
 * be used, so nothing of it is copied; then the app loads again. false = cancelled.
 */
export async function chooseFolderAfterLoadError(): Promise<boolean> {
  const result = await storeApi().chooseDataFolder()
  if (!result) return false
  await initStore()
  return true
}

/** Copies the data files into a new backup folder; returns its path. Refuses while saving fails. */
export async function createBackupNow(): Promise<string> {
  if (!(await flushNow())) throw new UserError('saving.refused.backup')
  return storeApi().createBackup()
}

/**
 * Save dialog for a single-file backup of the data in memory (saved or not).
 * Returns the path or null if cancelled.
 */
export function exportBackupFile(fileName: string): Promise<string | null> {
  return storeApi().exportBackupFile(getData(), fileName)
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
