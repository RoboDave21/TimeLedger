import { dialog, type OpenDialogOptions, type SaveDialogOptions } from 'electron'
import { getMainWindow } from '../window'

/** Open/save dialogs attached to the main window (when there is one). null = cancelled. */

export async function askSavePath(options: SaveDialogOptions): Promise<string | null> {
  const win = getMainWindow()
  const result = win
    ? await dialog.showSaveDialog(win, options)
    : await dialog.showSaveDialog(options)
  return result.canceled || !result.filePath ? null : result.filePath
}

export async function askOpenPath(options: OpenDialogOptions): Promise<string | null> {
  const win = getMainWindow()
  const result = win
    ? await dialog.showOpenDialog(win, options)
    : await dialog.showOpenDialog(options)
  return result.canceled || result.filePaths.length === 0 ? null : result.filePaths[0]
}
