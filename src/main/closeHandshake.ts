import { ipcMain, type BrowserWindow, type IpcMainEvent } from 'electron'
import { BEFORE_CLOSE_CHANNEL, BEFORE_CLOSE_DONE_CHANNEL } from '@shared/ipc'

/**
 * Save-on-close: when the window is about to close, ask the renderer to flush
 * its pending saves and wait for the acknowledgement (at most 3 seconds) before
 * really closing. The renderer side is `onBeforeClose` in the preload.
 */

const FLUSH_TIMEOUT_MS = 3000

/** Resolves when the renderer acknowledged, or after the timeout. */
function requestFlush(win: BrowserWindow): Promise<void> {
  return new Promise((resolve) => {
    const contents = win.webContents
    const finish = (): void => {
      clearTimeout(timer)
      ipcMain.removeListener(BEFORE_CLOSE_DONE_CHANNEL, onDone)
      resolve()
    }
    const onDone = (event: IpcMainEvent): void => {
      if (event.sender === contents) finish()
    }
    const timer = setTimeout(finish, FLUSH_TIMEOUT_MS)
    ipcMain.on(BEFORE_CLOSE_DONE_CHANNEL, onDone)
    contents.send(BEFORE_CLOSE_CHANNEL)
  })
}

/**
 * Installs the close guard. `beforeClose` runs first (e.g. saving the window
 * state); then the renderer is asked to flush; then the window closes for real.
 */
export function installCloseHandshake(win: BrowserWindow, beforeClose: () => Promise<void>): void {
  let allowClose = false
  let closing = false
  win.on('close', (event) => {
    if (allowClose) return
    event.preventDefault()
    if (closing) return
    closing = true
    void (async () => {
      await beforeClose().catch((err) => console.error('[window] before close failed', err))
      // A crashed renderer never answers; the timeout covers that case.
      if (!win.webContents.isDestroyed()) await requestFlush(win)
      allowClose = true
      if (!win.isDestroyed()) win.close()
    })()
  })
}
