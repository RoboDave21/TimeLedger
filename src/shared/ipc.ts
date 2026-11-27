import type {
  CloseAnswer,
  DataFileProblem,
  FolderSwitch,
  SaveChanges,
  SaveOptions
} from './saving/types'
import type {
  AppData,
  DocName,
  LegacyImportResult,
  SapStatementBatch,
  SapStatementFile,
  UpdatePrefsPatch,
  UpdateState
} from './types'
import type { DroppedFile, PickedTextFile } from './ipcFiles'

export { DROP_CHANNELS } from './ipcFiles'
export type { DroppedFile, PickedTextFile } from './ipcFiles'

/**
 * The contract between the renderer (UI) and the main process (files, dialogs).
 * The renderer calls these as `window.timeledger.<method>()`.
 *
 * To add a method: 1) add it here and to API_METHODS, 2) implement it in
 * src/main/ipc/ (register.ts will not compile until you do), 3) add it to the
 * browser fallback src/renderer/data/browserApi.ts. The preload forwards every
 * API_METHODS entry automatically; events (onBeforeClose, onNavigate,
 * onUpdateState), the one-way reportScreenReady and the dropped files
 * (openDropped...) are wired by hand.
 */

export interface SystemInfo {
  appVersion: string
  /** Folder that holds all JSON data files. */
  dataDir: string
  /** True when running via `npm run dev`. */
  isDev: boolean
  /**
   * Data files that could not be read at the last load. Each was renamed to
   * `<name>.corrupt-<timestamp>` and replaced by defaults; the UI should warn.
   */
  corruptFiles?: string[]
  /**
   * Data files of the last load that hold something TimeLedger never writes
   * (the data check). They were opened anyway; the UI shows a notice and main
   * backs the folder up before the next save.
   */
  dataProblems?: DataFileProblem[]
}

export interface TimeLedgerApi {
  /**
   * Reads every data file. Missing files are returned as defaults. A folder
   * that cannot be used throws a coded storage error (@shared/saving); a file
   * that fails the data check is opened anyway and reported in
   * `getSystemInfo().dataProblems`.
   */
  loadAll(): Promise<AppData>
  /**
   * Saves one change (the documents and years that differ from the disk) as
   * one batch: all or nothing, days first, settings and bookings last. Files
   * changed on disk since they were read stop the save ('conflict') unless
   * `options.overwrite`.
   */
  saveChanges(changes: SaveChanges, options?: SaveOptions): Promise<void>

  getSystemInfo(): Promise<SystemInfo>
  /** Opens the data folder in the file explorer. */
  openDataFolder(): Promise<void>
  /**
   * Lets the user pick a new data folder; checks and loads it before switching.
   * Returns the new folder's data, null when cancelled; a refused folder throws.
   */
  chooseDataFolder(): Promise<FolderSwitch | null>
  /** Copies all data files into a timestamped backup folder. Returns its path. */
  createBackup(): Promise<string>
  /**
   * Save dialog: writes `data` (the data in memory, saved or not) into one JSON
   * file named `fileName` by default. Returns the path or null if cancelled.
   */
  exportBackupFile(data: AppData, fileName: string): Promise<string | null>
  /** Open dialog: reads a file written by exportBackupFile. null = cancelled. Does not apply it. */
  importBackupFile(): Promise<AppData | null>

  readClipboardText(): Promise<string>
  writeClipboardText(text: string): Promise<void>
  /** Save dialog for a text file (e.g. CSV). Returns the path or null if cancelled. */
  saveTextFile(defaultFileName: string, content: string): Promise<string | null>

  /** Open dialog + parse the legacy Excel workbook. null = cancelled. Does not apply it. */
  pickLegacyExcel(): Promise<LegacyImportResult | null>

  /**
   * Open dialog + parse the SAP time statement (text file). null = cancelled.
   * Returns only the parsed result (no name, no personnel number); stores nothing.
   */
  pickSapStatement(): Promise<SapStatementFile | null>
  /**
   * Import of old years: open dialog for many statements (several files), or
   * for a folder (its `.txt` files, not subfolders). Read and parsed in main
   * like pickSapStatement; only the parsed results cross. null = cancelled.
   */
  pickSapStatements(): Promise<SapStatementBatch | null>
  pickSapStatementFolder(): Promise<SapStatementBatch | null>

  /**
   * Open dialog for one or more text files (e.g. project lists), read and
   * decoded. null = cancelled. Nothing is stored.
   */
  pickTextFiles(): Promise<PickedTextFile[] | null>

  /**
   * Drag and drop: the same as the pick... methods for files dropped onto the
   * screen (checked against FILE_DROP_RULES first). Main reads them by path,
   * checks the path and its ending again, and returns only the parsed result.
   */
  openDroppedLegacyExcel(file: DroppedFile): Promise<LegacyImportResult>
  openDroppedSapStatement(file: DroppedFile): Promise<SapStatementFile>
  openDroppedSapStatements(files: DroppedFile[]): Promise<SapStatementBatch>
  openDroppedTextFiles(files: DroppedFile[]): Promise<PickedTextFile[]>

  /**
   * Colours of the window's minimise / maximise / close buttons, which Windows
   * draws over the right end of the top bar. Sent on every theme change.
   */
  setWindowControlsColors(colors: WindowControlsColors): Promise<void>

  /** Updates (docs/features/updates.md): what Settings > Updates shows. */
  getUpdateState(): Promise<UpdateState>
  /** Looks for a newer version now (both layers); resolves when the check has ended. */
  checkForUpdates(): Promise<UpdateState>
  /** "Check for updates automatically at start" (the program's own settings file). */
  setUpdatePrefs(patch: UpdatePrefsPatch): Promise<UpdateState>
  /**
   * The one button for a ready update: main closes the window (saving like any
   * close) and then installs or starts again. false = nothing is ready. The
   * renderer saves first and calls this only when saving worked.
   */
  restartForUpdate(): Promise<boolean>

  /**
   * One-way, not a request: the screen files started (the app has loaded its
   * data or shown the load error), so main knows these files work.
   */
  reportScreenReady(): void

  /** Event: the update state changed. Returns a function that removes the handler. */
  onUpdateState(handler: (state: UpdateState) => void): () => void

  /**
   * Event, not a request: `handler` runs when the window is about to close so the
   * renderer can save. Its answer decides: 'close', or 'stay' (saving failed and
   * the user keeps working). Main waits for the answer without a time limit (a
   * slow save is never cut off); only a crashed renderer closes without one.
   * Returns a function that removes the handler.
   */
  onBeforeClose(handler: () => Promise<CloseAnswer>): () => void

  /**
   * Event: the mouse back / forward buttons (or a keyboard's browser keys) were
   * pressed on the window (Windows sends them as `app-command`). Returns a
   * function that removes the handler.
   */
  onNavigate(handler: (direction: NavigateDirection) => void): () => void
}

/**
 * Top bar colour behind the window controls and the colour of their symbols
 * ("#rrggbb"), plus the theme preference: Windows picks the hover shade of
 * minimise / maximise (dark or light) from it, not from the colours.
 */
export interface WindowControlsColors {
  color: string
  symbolColor: string
  theme: 'system' | 'light' | 'dark'
}

/** Direction of a back / forward request from the window. */
export type NavigateDirection = 'back' | 'forward'

/** API members wired by hand in the preload (events, one-way messages, dropped files), not invoke calls. */
export type ApiEventMethod =
  | 'onBeforeClose'
  | 'onNavigate'
  | 'onUpdateState'
  | 'reportScreenReady'
  | 'openDroppedLegacyExcel'
  | 'openDroppedSapStatement'
  | 'openDroppedSapStatements'
  | 'openDroppedTextFiles'

/** API members that are request/response calls via ipcRenderer.invoke. */
export type ApiInvokeMethod = Exclude<keyof TimeLedgerApi, ApiEventMethod>

/** Main -> renderer: "the window is closing, flush your saves". */
export const BEFORE_CLOSE_CHANNEL = 'timeledger:event:before-close'
/** Renderer -> main: the answer to before-close, a CloseAnswer ('close' | 'stay'). */
export const BEFORE_CLOSE_DONE_CHANNEL = 'timeledger:event:before-close-done'
/** Main -> renderer: the mouse back / forward button was pressed ('back' | 'forward'). */
export const NAVIGATE_CHANNEL = 'timeledger:event:navigate'
/** Renderer -> main: the screen files started (see reportScreenReady). */
export const SCREEN_READY_CHANNEL = 'timeledger:event:screen-ready'
/** Main -> renderer: the update state changed (an UpdateState). */
export const UPDATE_STATE_CHANNEL = 'timeledger:event:update-state'

const DOC_NAME_SET: Record<DocName, true> = {
  settings: true,
  projects: true,
  holidays: true,
  adjustments: true,
  bookings: true,
  weekAllocations: true,
  sapBalances: true
}

/** Every named document; the file name is `<name>.json`. */
export const DOC_NAMES = Object.keys(DOC_NAME_SET) as DocName[]

export function isDocName(value: unknown): value is DocName {
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(DOC_NAME_SET, value)
}

/** IPC channel name for an API method. */
export function channelFor(method: ApiInvokeMethod): string {
  return `timeledger:${method}`
}

/** All request/response method names; used by preload and main to wire the channels. */
export const API_METHODS: ApiInvokeMethod[] = [
  'loadAll',
  'saveChanges',
  'getSystemInfo',
  'openDataFolder',
  'chooseDataFolder',
  'createBackup',
  'exportBackupFile',
  'importBackupFile',
  'readClipboardText',
  'writeClipboardText',
  'saveTextFile',
  'pickLegacyExcel',
  'pickSapStatement',
  'pickSapStatements',
  'pickSapStatementFolder',
  'pickTextFiles',
  'setWindowControlsColors',
  'getUpdateState',
  'checkForUpdates',
  'setUpdatePrefs',
  'restartForUpdate'
]
