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
}

export function createMainContext(
  userDataDir: string,
  dataDir: string,
  isDev: boolean
): MainContext {
  return { userDataDir, dataDir, isDev, corruptFiles: [] }
}
