import { app, clipboard, shell } from 'electron'
import { mkdir } from 'node:fs/promises'
import type { SystemInfo } from '@shared/ipc'
import type { MainContext } from '../mainContext'
import { createBackup } from '../storage/backup'
import { moveDataDir } from '../storage/moveData'
import { askOpenPath } from './dialogs'
import type { HandlerMap } from './types'
import { expectString } from './validate'

/** App info, data folder, backups and clipboard. */
export function systemHandlers(
  ctx: MainContext
): Pick<
  HandlerMap,
  | 'getSystemInfo'
  | 'openDataFolder'
  | 'chooseDataFolder'
  | 'createBackup'
  | 'readClipboardText'
  | 'writeClipboardText'
> {
  const info = (): SystemInfo => ({
    appVersion: app.getVersion(),
    dataDir: ctx.dataDir,
    isDev: ctx.isDev,
    corruptFiles: [...ctx.corruptFiles]
  })

  return {
    getSystemInfo: () => info(),
    openDataFolder: async () => {
      // A fresh installation has no folder until the first save.
      await mkdir(ctx.dataDir, { recursive: true })
      const error = await shell.openPath(ctx.dataDir)
      if (error) throw new Error(error)
    },
    chooseDataFolder: async () => {
      const folder = await askOpenPath({
        title: 'Choose a folder for the TimeLedger data',
        defaultPath: ctx.dataDir,
        properties: ['openDirectory', 'createDirectory']
      })
      if (!folder) return null
      const moved = await moveDataDir(ctx.dataDir, folder, ctx.userDataDir)
      ctx.dataDir = moved.dataDir
      return info()
    },
    createBackup: () => createBackup(ctx.dataDir),
    readClipboardText: () => clipboard.readText(),
    writeClipboardText: (text) => {
      clipboard.writeText(expectString(text, 'Clipboard text'))
    }
  }
}
