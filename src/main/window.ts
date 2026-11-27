import { app, BrowserWindow } from 'electron'
import { join } from 'node:path'
import { NAVIGATE_CHANNEL } from '@shared/ipc'
import { installCloseHandshake } from './closeHandshake'
import { isDev } from './appPaths'
import { devToolsAllowed, lockWindowOpening } from './security'
import { initialTitleBarOverlay } from './titleBar'
import { loadScreenFiles } from './updates/screenLoader'
import type { ScreenStore } from './updates/screenStore'
import { updatesEnabled } from './updates/updateConfig'
import { loadWindowState, saveWindowState } from './windowState'

/**
 * Creates the application window: no native title bar (the top bar plus the
 * native window controls, see titleBar.ts), remembered size/position, security
 * settings (security.ts: only https: links leave the app, in the browser; no
 * DevTools in the installed program), save-on-close, the mouse
 * back / forward buttons, no navigation away from the app (a dropped file),
 * and which screen files load (updates/screenLoader.ts).
 */

let mainWindow: BrowserWindow | null = null

/** The main window, if it is open (used by dialogs). */
export function getMainWindow(): BrowserWindow | null {
  return mainWindow && !mainWindow.isDestroyed() ? mainWindow : null
}

export async function createMainWindow(
  userDataDir: string,
  screens: ScreenStore
): Promise<BrowserWindow> {
  const state = await loadWindowState(userDataDir)
  const win = new BrowserWindow({
    width: state.width,
    height: state.height,
    x: state.x,
    y: state.y,
    minWidth: 1024,
    minHeight: 640,
    show: false,
    autoHideMenuBar: true,
    // Taskbar / Alt+Tab name; the page's <title> is the same.
    title: 'TimeLedger',
    // Window and taskbar icon. The installed app takes it from its exe (packaged by
    // electron-builder from build/icon.ico); in development the exe is electron.exe,
    // so point at the same file directly.
    ...(isDev ? { icon: join(app.getAppPath(), 'build', 'icon.ico') } : {}),
    titleBarStyle: 'hidden',
    titleBarOverlay: initialTitleBarOverlay(),
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      // The installed program has no DevTools (neither menu nor Ctrl+Shift+I / F12).
      devTools: devToolsAllowed()
    }
  })
  mainWindow = win

  win.once('ready-to-show', () => {
    if (state.maximized) win.maximize()
    win.show()
  })
  win.on('closed', () => {
    if (mainWindow === win) mainWindow = null
  })

  // No new window ever opens inside the app; an https: link opens in the default browser.
  lockWindowOpening(win.webContents)

  // A file dropped outside a drop area must never replace the app with that file.
  // The screen already prevents it (ui/FileDrop); this is the second lock.
  win.webContents.on('will-navigate', (event, url) => {
    if (!sameDocument(url, win.webContents.getURL())) event.preventDefault()
  })

  installCloseHandshake(win, () => saveWindowState(userDataDir, win))

  // Mouse back / forward buttons (and keyboard browser keys) arrive on Windows as
  // app-command; the UI moves through its own screen history (navInput.ts).
  win.on('app-command', (_event, command) => {
    if (command === 'browser-backward') win.webContents.send(NAVIGATE_CHANNEL, 'back')
    else if (command === 'browser-forward') win.webContents.send(NAVIGATE_CHANNEL, 'forward')
  })

  if (!app.isPackaged && process.env['ELECTRON_RENDERER_URL']) {
    void win.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    // The newest working screen package, else the copy inside the program.
    loadScreenFiles(win, screens, updatesEnabled())
  }
  return win
}

/** Same page apart from the #fragment (in-page navigation stays allowed). */
function sameDocument(a: string, b: string): boolean {
  return a.split('#')[0] === b.split('#')[0]
}

/** Second launch of the app: bring the existing window to the front. */
export function focusMainWindow(): void {
  const win = getMainWindow()
  if (!win) return
  if (win.isMinimized()) win.restore()
  win.show()
  win.focus()
}
