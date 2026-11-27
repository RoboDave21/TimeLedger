import { ipcMain, type BrowserWindow, type IpcMainEvent } from 'electron'
import { BEFORE_CLOSE_CHANNEL, BEFORE_CLOSE_DONE_CHANNEL } from '@shared/ipc'
import type { CloseAnswer } from '@shared/saving'

/**
 * Save-on-close (docs/features/data-storage.md "Save on close"): when the
 * window is about to close, ask the renderer and wait for its answer. The
 * renderer commits the input being typed in, saves, and answers 'close' when
 * everything is on disk - or, when saving failed, asks the user (Retry /
 * Save a rescue copy / Close anyway / keep working) and answers 'stay' or
 * 'close'. There is no time limit: a slow save (a network drive, OneDrive) is
 * never cut off. Only a renderer that is gone or hangs closes without an
 * answer - there is nothing left to save from it.
 */

function askRenderer(win: BrowserWindow): Promise<CloseAnswer> {
  return new Promise((resolve) => {
    const contents = win.webContents
    const finish = (answer: CloseAnswer): void => {
      ipcMain.removeListener(BEFORE_CLOSE_DONE_CHANNEL, onDone)
      contents.removeListener('render-process-gone', onGone)
      win.removeListener('unresponsive', onGone)
      resolve(answer)
    }
    const onDone = (event: IpcMainEvent, answer: unknown): void => {
      if (event.sender === contents) finish(answer === 'stay' ? 'stay' : 'close')
    }
    const onGone = (): void => finish('close')
    ipcMain.on(BEFORE_CLOSE_DONE_CHANNEL, onDone)
    contents.once('render-process-gone', onGone)
    win.once('unresponsive', onGone)
    contents.send(BEFORE_CLOSE_CHANNEL)
  })
}

/**
 * Installs the close guard. `beforeClose` runs first (e.g. saving the window
 * state); then the renderer is asked; then the window closes for real - or
 * stays open when the renderer answered 'stay'.
 */
export function installCloseHandshake(win: BrowserWindow, beforeClose: () => Promise<void>): void {
  let allowClose = false
  let asking = false
  win.on('close', (event) => {
    if (allowClose) return
    event.preventDefault()
    // A second click on X while the renderer is still answering changes nothing.
    if (asking) return
    asking = true
    void (async () => {
      await beforeClose().catch((err) => console.error('[window] before close failed', err))
      const contents = win.webContents
      const gone = contents.isDestroyed() || contents.isCrashed()
      const answer = gone ? 'close' : await askRenderer(win)
      asking = false
      if (answer === 'stay') return
      allowClose = true
      if (!win.isDestroyed()) win.close()
    })()
  })
}
