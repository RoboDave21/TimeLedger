import { ipcMain } from 'electron'
import { legacyErrorMessage, sapStatementErrorMessage, type FileDropKind } from '@shared/importers'
import { DROP_CHANNELS } from '@shared/ipc'
import { readLegacyExcelFile } from './legacyHandlers'
import { readSapStatementFile } from './sapStatementHandlers'
import { readSapStatementFiles } from './sapStatementsHandlers'
import { readTextFiles } from './textFileHandlers'
import { expectDroppedPaths } from './validate'

/**
 * Files dropped onto the Import and Check screens. The preload sends their
 * paths (webUtils.getPathForFile); they are checked here again
 * (expectDroppedPaths) and then read exactly like a file picked in the dialog.
 */
export function registerDropHandlers(): void {
  ipcMain.handle(DROP_CHANNELS.sapStatement, (_event, paths: unknown) =>
    readSapStatementFile(
      checked(paths, 'sapStatement', sapStatementErrorMessage('unreadableFile'))[0]!
    )
  )
  ipcMain.handle(DROP_CHANNELS.sapStatements, (_event, paths: unknown) =>
    readSapStatementFiles(checked(paths, 'sapStatements'))
  )
  ipcMain.handle(DROP_CHANNELS.textFiles, (_event, paths: unknown) =>
    readTextFiles(checked(paths, 'textFiles'))
  )
  ipcMain.handle(DROP_CHANNELS.legacyExcel, (_event, paths: unknown) =>
    readLegacyExcelFile(checked(paths, 'legacyExcel', legacyErrorMessage('notAWorkbook'))[0]!)
  )
}

/** The checked paths; a refused drop gets the place's coded "cannot read" error when it has one. */
function checked(paths: unknown, kind: FileDropKind, codedError?: string): string[] {
  try {
    return expectDroppedPaths(paths, kind)
  } catch (err) {
    if (codedError) throw new Error(codedError)
    throw err
  }
}
