import { app, type IpcMainEvent, type IpcMainInvokeEvent } from 'electron'
import { isLoadedScreenUrl } from '../updates/screenLoader'
import { getMainWindow } from '../window'

/**
 * Who may call the main process (docs/ARCHITECTURE.md, "IPC"): only the app's
 * own page - the main frame of the main window, showing the screen files that
 * were loaded (screenLoader.ts) or, in `npm run dev`, the dev server's page.
 * Anything else (a frame inside the page, another window, a page the window
 * was somehow taken to) is refused before a handler runs.
 */

/** The dev server's address in `npm run dev`; '' in a build. */
function devRendererUrl(): string {
  return (!app.isPackaged && process.env['ELECTRON_RENDERER_URL']) || ''
}

/** Same origin as the dev server's page ('' = no dev server: never). */
export function isDevServerPage(url: string, devUrl: string): boolean {
  if (!devUrl) return false
  try {
    return new URL(url).origin === new URL(devUrl).origin
  } catch {
    return false
  }
}

/** The call comes from the app's own page in the main window. */
export function fromAppPage(event: IpcMainInvokeEvent | IpcMainEvent): boolean {
  const win = getMainWindow()
  if (!win || event.sender !== win.webContents) return false
  const frame = event.senderFrame
  // Only the top frame (a frame inside the page has a parent).
  if (!frame || frame.parent !== null) return false
  return isLoadedScreenUrl(frame.url) || isDevServerPage(frame.url, devRendererUrl())
}

/** Throws (the renderer sees a rejected call) unless the call comes from the app's own page. */
export function expectAppPage(event: IpcMainInvokeEvent | IpcMainEvent): void {
  if (!fromAppPage(event)) throw new Error('Refused: the call does not come from the app')
}
