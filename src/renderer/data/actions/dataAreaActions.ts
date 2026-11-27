/**
 * Settings › Data › "Your data": export, import and delete the projects, the
 * times or the SAP bookings, each as one undo step; the backup made before a
 * delete or a replacing import. The pure logic is in @shared/dataAreas.
 */
import {
  areaFileText,
  buildAreaFile,
  deleteArea,
  planAreaImport,
  type AreaFile,
  type AreaKind,
  type DeleteScope,
  type ImportPreview,
  type ProjectChoices
} from '@shared/dataAreas'
import { sameJson } from '@shared/util'
import { isBrowserPreview } from '../api'
import { pickTextFile } from '../browserFiles'
import type { AppData } from '@shared/types'
import { commit, type UndoLabel } from '../history'
import { getData, useAppStore } from '../store'
import { holidayYearsNeeded, replaceAllData } from './dataActions'
import { withHolidayYears } from './holidayActions'
import { createBackupNow, saveTextFile } from './systemActions'

const IMPORT_LABELS: Record<AreaKind, UndoLabel> = {
  projects: 'importProjectsFile',
  times: 'importTimesFile',
  bookings: 'importBookingsFile'
}

const DELETE_LABELS: Record<DeleteScope, UndoLabel> = {
  projects: 'deleteProjectsArea',
  times: 'deleteTimesArea',
  bookings: 'deleteBookingsArea',
  everything: 'deleteEverything'
}

/** Save dialog (browser preview: a download) for the file of one area. Returns the path or null. */
export function exportDataArea(area: AreaKind, fileName: string): Promise<string | null> {
  const version = useAppStore.getState().systemInfo?.appVersion ?? ''
  return saveTextFile(fileName, areaFileText(buildAreaFile(getData(), area, version)))
}

/**
 * Lets the user pick an area file and returns its text, or null when
 * cancelled. The window's own file picker in the desktop app and the browser
 * preview alike: a JSON file is only read, nothing is written, so it needs
 * nothing from the main process.
 */
export function pickDataAreaFile(): Promise<string | null> {
  return pickTextFile('.json,application/json')
}

/**
 * The automatic backup before a delete or a replacing import: its folder
 * name, or null in the browser preview (no data folder there). Throws when
 * the backup fails; the caller then changes nothing.
 */
export async function backupBeforeChange(): Promise<string | null> {
  if (isBrowserPreview()) return null
  const path = await createBackupNow()
  return path.split(/[\\/]/).filter(Boolean).pop() ?? path
}

/**
 * "Import from a backup file": a backup of the data folder first, then all
 * data is replaced. Returns the backup's folder name (null in the browser
 * preview); throws - and changes nothing - when the backup fails.
 */
export async function replaceAllWithBackup(data: AppData): Promise<string | null> {
  const backup = await backupBeforeChange()
  replaceAllData(data)
  return backup
}

/**
 * Applies an area file (add, or with `replace` the area becomes the file) as
 * one undo step, with the user's choices for file projects on a shared
 * receiver (`choices`). Holiday years of imported days are generated in the
 * same step, so targets on their public holidays are right at once.
 */
export function importDataArea(
  file: AreaFile,
  replace: boolean,
  choices: ProjectChoices = {}
): ImportPreview {
  let preview: ImportPreview | undefined
  const { today } = useAppStore.getState()
  commit(IMPORT_LABELS[file.area], (data) => {
    const result = planAreaImport(data, file, replace, choices)
    preview = result.preview
    if (result.data === data) return data
    return withHolidayYears(result.data, holidayYearsNeeded(result.data, today))
  })
  if (!preview) throw new Error('import not applied')
  return preview
}

/** Deletes an area (or everything) as one undo step. Returns false when there was nothing to delete. */
export function deleteDataArea(scope: DeleteScope): boolean {
  return commit(DELETE_LABELS[scope], (data) => {
    const after = deleteArea(data, scope)
    return sameJson(after, data) ? data : after
  })
}
