import { todayIso } from '@shared/calendar'
import { storageError } from '@shared/saving'
import type { MainContext } from '../mainContext'
import { createBackup } from '../storage/backup'
import { loadAll, saveChanges } from '../storage/dataStore'
import { isFolder } from '../storage/paths'
import type { HandlerMap } from './types'
import { expectSaveChanges, expectSaveOptions } from './validate'

/**
 * Loading and saving the data documents. A data folder that cannot be used
 * (damaged pointer file, missing folder) is reported as a coded error, never
 * replaced by an empty start; a folder that disappears while the app runs is
 * not created again by a save. Files that fail the data check are loaded
 * anyway and reported; the first save after that backs the folder up.
 */
export function dataHandlers(ctx: MainContext): Pick<HandlerMap, 'loadAll' | 'saveChanges'> {
  /** Throws when the folder cannot be used right now. */
  async function checkFolder(): Promise<void> {
    const problem = ctx.dataProblem
    // A missing folder may be back (drive plugged in, OneDrive synced): "Try again" works then.
    if (problem?.code === 'folderMissing' && (await isFolder(problem.path))) ctx.dataProblem = undefined
    if (ctx.dataProblem) throw storageError(ctx.dataProblem.code, { path: ctx.dataProblem.path })
  }

  /**
   * The folder was opened with files that fail the data check: before the
   * first save changes anything, a copy of the folder as it was. A failed
   * backup is logged and does not stop saving (the startup backup is there too).
   */
  async function backupIfAsked(): Promise<void> {
    if (!ctx.backupBeforeNextSave) return
    ctx.backupBeforeNextSave = false
    await createBackup(ctx.dataDir).catch((err) =>
      console.error('[backup] backup before the first save failed', err)
    )
  }

  return {
    loadAll: async () => {
      await checkFolder()
      ctx.corruptFiles = []
      ctx.dataProblems = []
      const data = await loadAll(
        ctx.dataDir,
        todayIso(),
        (path) => ctx.corruptFiles.push(path),
        (problem) => ctx.dataProblems.push(problem)
      )
      ctx.backupBeforeNextSave = ctx.dataProblems.length > 0
      ctx.folderSeen = await isFolder(ctx.dataDir)
      return data
    },
    saveChanges: async (changes, options) => {
      const checked = expectSaveChanges(changes)
      const opts = expectSaveOptions(options)
      await checkFolder()
      if (ctx.folderSeen && !(await isFolder(ctx.dataDir)))
        throw storageError('folderGone', { path: ctx.dataDir })
      await backupIfAsked()
      await saveChanges(ctx.dataDir, checked, opts)
      ctx.folderSeen = true
    }
  }
}
