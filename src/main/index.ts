import { app, BrowserWindow } from 'electron'
import { isDev, resolveStartupDataDir, separateDevUserData, userDataDir } from './appPaths'
import { registerIpcHandlers } from './ipc/register'
import { createMainContext } from './mainContext'
import { autoBackup } from './storage/backup'
import { createMainWindow, focusMainWindow } from './window'

/**
 * Main process entry: single-instance lock, data folder, startup backup,
 * IPC handlers, window. See docs/features/data-storage.md.
 */

separateDevUserData()

if (!app.requestSingleInstanceLock()) {
  // Another TimeLedger is already running; it gets focused via 'second-instance'.
  app.quit()
} else {
  app.on('second-instance', focusMainWindow)

  void app.whenReady().then(async () => {
    const dataDir = await resolveStartupDataDir()
    const ctx = createMainContext(userDataDir(), dataDir, isDev)

    // A failed backup must not stop the app from starting.
    await autoBackup(dataDir).catch((err) => console.error('[backup] startup backup failed', err))

    registerIpcHandlers(ctx)
    await createMainWindow(ctx.userDataDir)

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) void createMainWindow(ctx.userDataDir)
    })
  })

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit()
  })
}
