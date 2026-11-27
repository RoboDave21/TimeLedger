import type { SystemInfo } from '../ipc'
import type { AppData, DocTypes, YearDays } from '../types'

/**
 * Types of saving between the renderer and main (docs/features/data-storage.md).
 */

/**
 * One change of the data as one save: the named documents and years that
 * differ from what is on disk. Main writes them together (journal, then one
 * rename after the other: days first, settings and bookings last).
 * A year with no days removes its file.
 */
export interface SaveChanges {
  docs: Partial<DocTypes>
  days: Record<string, YearDays>
}

export interface SaveOptions {
  /**
   * "Keep my version": write even over files that changed on disk since
   * TimeLedger read them (after the user chose so in the conflict question).
   */
  overwrite?: boolean
}

/**
 * A data file of the folder that holds something TimeLedger never writes,
 * found by the data check on load. The data is opened anyway (as before the
 * check existed); the app shows a notice and backs the folder up before the
 * next save. `place`: "days-2019.json › 2019-03-04 › intervals › 2 › kind".
 */
export interface DataFileProblem {
  file: string
  place: string
}

/** The renderer's answer when the window is about to close. */
export type CloseAnswer = 'close' | 'stay'

/** A successful "choose another data folder": the data now in use and where. */
export interface FolderSwitch {
  info: SystemInfo
  /** The data of the new folder, as loaded (the renderer replaces its data with it). */
  data: AppData
  /** True when the folder already held TimeLedger data (adopted, nothing copied). */
  adopted: boolean
}
