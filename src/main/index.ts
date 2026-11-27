import { app, BrowserWindow } from 'electron'
import { UPDATE_STATE_CHANNEL } from '@shared/ipc'
import { isDev, resolveStartupDataDir, separateDevUserData, userDataDir } from './appPaths'
import { registerIpcHandlers } from './ipc/register'
import { createMainContext } from './mainContext'
import { lockDownSession } from './security'
import { autoBackup } from './storage/backup'
import { afterAllWindowsClosed, initUpdates, onUpdateState } from './updates/updater'
import { createMainWindow, focusMainWindow, getMainWindow } from './window'

/**
 * Main process entry: single-instance lock, data folder, startup backup,
 * session locks (security.ts), IPC handlers, updates, window.
 * See docs/features/data-storage.md and docs/features/updates.md.
 */

separateDevUserData()

if (!app.requestSingleInstanceLock()) {
  // Another TimeLedger is already running; it gets focused via 'second-instance'.
  app.quit()
} else {
  app.on('second-instance', focusMainWindow)

  void app.whenReady().then(async () => {
    // No browser permission (camera, notifications, ...), the CSP also as a header.
    lockDownSession()
    const { dataDir, problem } = await resolveStartupDataDir()
    const ctx = createMainContext(userDataDir(), dataDir, isDev, problem)

    // A failed backup must not stop the app from starting. No backup of a folder
    // that cannot be used (the load error screen explains it).
    if (!problem)
      await autoBackup(dataDir).catch((err) => console.error('[backup] startup backup failed', err))

    // Updates never touch the data folder: their files live in userData.
    const screens = initUpdates(ctx.userDataDir)
    onUpdateState((state) => getMainWindow()?.webContents.send(UPDATE_STATE_CHANNEL, state))

    registerIpcHandlers(ctx)
    await createMainWindow(ctx.userDataDir, screens)

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0)
        void createMainWindow(ctx.userDataDir, screens)
    })
  })

  app.on('window-all-closed', () => {
    // "Install and restart" / "Restart" for an update: the window has closed (and saved).
    if (afterAllWindowsClosed()) return
    if (process.platform !== 'darwin') app.quit()
  })
}
