import type { DataFileProblem } from '@shared/saving'
import type { ResolvedDataDir } from './storage/paths'

/**
 * Small piece of shared main-process state: where the data lives right now.
 * The data folder can change at runtime ("move data folder"), so handlers
 * always read it from here instead of capturing it once.
 */

export interface MainContext {
  readonly userDataDir: string
  readonly isDev: boolean
  dataDir: string
  /** Files moved aside as corrupt during the last load (reported via getSystemInfo). */
  corruptFiles: string[]
  /** Files that failed the data check at the last load (opened anyway; reported via getSystemInfo). */
  dataProblems: DataFileProblem[]
  /** Set when dataProblems were found: the next save first backs the folder up (once). */
  backupBeforeNextSave: boolean
  /**
   * Why the data folder cannot be used (damaged pointer file, configured folder
   * missing): loading reports it instead of starting empty; cleared by
   * choosing a folder (or when a missing folder is there again).
   */
  dataProblem?: ResolvedDataDir['problem']
  /**
   * True once the data folder existed (at load or after the first save). A
   * save then never creates it again: a folder that disappeared (drive
   * unplugged) is reported instead of being filled with a few new files.
   */
  folderSeen: boolean
}

export function createMainContext(
  userDataDir: string,
  dataDir: string,
  isDev: boolean,
  dataProblem?: ResolvedDataDir['problem']
): MainContext {
  return {
    userDataDir,
    dataDir,
    isDev,
    corruptFiles: [],
    dataProblems: [],
    backupBeforeNextSave: false,
    dataProblem,
    folderSeen: false
  }
}
