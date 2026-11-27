import { ipcMain } from 'electron'
import { legacyErrorMessage, sapStatementErrorMessage, type FileDropKind } from '@shared/importers'
import { DROP_CHANNELS } from '@shared/ipc'
import { readLegacyExcelFile } from './legacyHandlers'
import { readSapStatementFile } from './sapStatementHandlers'
import { readSapStatementFiles } from './sapStatementsHandlers'
import { expectAppPage } from './sender'
import { readTextFiles } from './textFileHandlers'
import { expectDroppedPaths } from './validate'

/**
 * Files dropped onto the Import and Check screens. The preload sends their
 * paths (webUtils.getPathForFile); they are checked here again
 * (expectDroppedPaths) and then read exactly like a file picked in the dialog.
 */
export function registerDropHandlers(): void {
  // Like every API handler: only calls from the app's own page (sender.ts).
  const handle = (channel: string, read: (paths: unknown) => unknown): void => {
    ipcMain.handle(channel, (event, paths: unknown) => {
      expectAppPage(event)
      return read(paths)
    })
  }
  handle(DROP_CHANNELS.sapStatement, (paths) =>
    readSapStatementFile(
      checked(paths, 'sapStatement', sapStatementErrorMessage('unreadableFile'))[0]!
    )
  )
  handle(DROP_CHANNELS.sapStatements, (paths) =>
    readSapStatementFiles(checked(paths, 'sapStatements'))
  )
  handle(DROP_CHANNELS.textFiles, (paths) => readTextFiles(checked(paths, 'textFiles')))
  handle(DROP_CHANNELS.legacyExcel, (paths) =>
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
