import { app, clipboard, shell } from 'electron'
import { mkdir } from 'node:fs/promises'
import { todayIso } from '@shared/calendar'
import type { SystemInfo } from '@shared/ipc'
import type { FolderSwitch } from '@shared/saving'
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
    corruptFiles: [...ctx.corruptFiles],
    dataProblems: [...ctx.dataProblems]
  })

  return {
    getSystemInfo: () => info(),
    openDataFolder: async () => {
      // A fresh installation has no folder until the first save.
      await mkdir(ctx.dataDir, { recursive: true })
      const error = await shell.openPath(ctx.dataDir)
      if (error) throw new Error(error)
    },
    // The new folder is checked and loaded first (storage/moveData.ts); only a
    // successful switch changes where the app writes. A refused or failed one
    // throws and leaves everything bound to the old folder.
    chooseDataFolder: async (): Promise<FolderSwitch | null> => {
      const folder = await askOpenPath({
        title: 'Choose a folder for the TimeLedger data',
        defaultPath: ctx.dataDir,
        properties: ['openDirectory', 'createDirectory']
      })
      if (!folder) return null
      // A folder that could not be used (damaged pointer, missing) is not copied from.
      const from = ctx.dataProblem ? null : ctx.dataDir
      const moved = await moveDataDir(from, folder, ctx.userDataDir, todayIso())
      ctx.dataDir = moved.dataDir
      ctx.dataProblem = undefined
      ctx.corruptFiles = []
      ctx.dataProblems = moved.problems
      ctx.backupBeforeNextSave = moved.problems.length > 0
      ctx.folderSeen = true
      return { info: info(), data: moved.data, adopted: moved.adopted }
    },
    createBackup: () => createBackup(ctx.dataDir),
    readClipboardText: () => clipboard.readText(),
    writeClipboardText: (text) => {
      clipboard.writeText(expectString(text, 'Clipboard text'))
    }
  }
}
