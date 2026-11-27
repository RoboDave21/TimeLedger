import { app } from 'electron'
import { readFile } from 'node:fs/promises'
import { basename, extname, join } from 'node:path'
import { todayIso } from '@shared/calendar'
import { backupErrorMessage } from '@shared/importers'
import { buildBackupFile, parseBackupFile } from '../storage/backupFile'
import { jsonText, writeTextAtomic } from '../storage/jsonFile'
import { askOpenPath, askSavePath } from './dialogs'
import type { HandlerMap } from './types'
import { expectAppData, expectString } from './validate'

const BOM = '﻿'

/**
 * Single-file backup export/import and "save as" for text files such as CSV.
 * Exported files are written atomically (temp file, fsync, rename). The
 * suggested file name counts only as a name (its last part): the dialog starts
 * in Documents, whatever folder the name might contain.
 */
export function fileHandlers(): Pick<
  HandlerMap,
  'exportBackupFile' | 'importBackupFile' | 'saveTextFile'
> {
  return {
    // The data comes from the renderer's memory, never from the disk: it includes
    // changes not saved yet, so it is also the rescue copy when saving fails.
    exportBackupFile: async (data, fileName) => {
      const checked = expectAppData(data)
      const name = fileNameOnly(expectString(fileName, 'File name'), 'TimeLedger.json')
      const path = await askSavePath({
        defaultPath: join(app.getPath('documents'), name),
        filters: [{ name: 'TimeLedger', extensions: ['json'] }]
      })
      if (!path) return null
      await writeTextAtomic(path, jsonText(buildBackupFile(checked)))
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
      const name = fileNameOnly(expectString(defaultFileName, 'File name'), 'TimeLedger.txt')
      const text = expectString(content, 'File content')
      const ext = extname(name).replace('.', '')
      const path = await askSavePath({
        defaultPath: join(app.getPath('documents'), name),
        filters: ext ? [{ name: ext.toUpperCase(), extensions: [ext] }] : []
      })
      if (!path) return null
      // UTF-8 with byte order mark: Excel then opens CSV with the right characters (ä, ö, ü).
      await writeTextAtomic(path, BOM + text)
      return path
    }
  }
}

/** The last part of a suggested name ("..\x\a.csv" -> "a.csv"); `fallback` when nothing is left. */
export function fileNameOnly(name: string, fallback: string): string {
  const base = basename(name.replace(/\\/g, '/')).trim()
  return base && base !== '.' && base !== '..' ? base : fallback
}
