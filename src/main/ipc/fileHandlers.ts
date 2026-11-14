import { app } from 'electron'
import { readFile, writeFile } from 'node:fs/promises'
import { extname, join } from 'node:path'
import { todayIso } from '@shared/calendar'
import { backupErrorMessage } from '@shared/importers'
import type { MainContext } from '../mainContext'
import { buildBackupFile, parseBackupFile } from '../storage/backupFile'
import { loadAll } from '../storage/dataStore'
import { askOpenPath, askSavePath } from './dialogs'
import type { HandlerMap } from './types'
import { expectString } from './validate'

/** Single-file backup export/import and "save as" for text files such as CSV. */
export function fileHandlers(
  ctx: MainContext
): Pick<HandlerMap, 'exportBackupFile' | 'importBackupFile' | 'saveTextFile'> {
  return {
    exportBackupFile: async () => {
      const path = await askSavePath({
        title: 'Export backup',
        defaultPath: join(app.getPath('documents'), `TimeLedger-backup-${todayIso()}.json`),
        filters: [{ name: 'TimeLedger backup', extensions: ['json'] }]
      })
      if (!path) return null
      // Reads what is on disk; the renderer flushes pending saves before calling this.
      const data = await loadAll(ctx.dataDir, todayIso())
      await writeFile(path, JSON.stringify(buildBackupFile(data), null, 2) + '\n', 'utf8')
      return path
    },

    importBackupFile: async () => {
      const path = await askOpenPath({
        title: 'Import backup',
        properties: ['openFile'],
        filters: [{ name: 'TimeLedger backup', extensions: ['json'] }]
      })
      if (!path) return null
      let parsed: unknown
      try {
        parsed = JSON.parse((await readFile(path, 'utf8')).replace(/^﻿/, ''))
      } catch {
        throw new Error(backupErrorMessage('notABackup'))
      }
      // Validated and completed with defaults, but not applied: the renderer decides.
      return parseBackupFile(parsed, todayIso())
    },

    saveTextFile: async (defaultFileName, content) => {
      const name = expectString(defaultFileName, 'File name')
      const text = expectString(content, 'File content')
      const ext = extname(name).replace('.', '')
      const path = await askSavePath({
        defaultPath: join(app.getPath('documents'), name),
        filters: ext ? [{ name: ext.toUpperCase(), extensions: [ext] }] : []
      })
      if (!path) return null
      // UTF-8 with byte order mark: Excel then opens CSV with the right characters (ä, ö, ü).
      await writeFile(path, '﻿' + text, 'utf8')
      return path
    }
  }
}
