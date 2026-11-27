import ExcelJS from 'exceljs'
import { stat } from 'node:fs/promises'
import { basename } from 'node:path'
import { legacyErrorMessage } from '@shared/importers'
import type { LegacyImportResult } from '@shared/types'
import { readLegacyWorkbook } from '../legacy/readWorkbook'
import { askOpenPath } from './dialogs'
import type { HandlerMap } from './types'

/**
 * Reads the old Excel workbook with exceljs and returns the result WITHOUT
 * applying it (the Import screen previews and applies it). Used by the
 * dialog and by a dropped file (dropHandlers.ts). Errors carry a code (see
 * @shared/importers legacyError) so the screen can show them in the UI language.
 * A file over `MAX_WORKBOOK_BYTES` is refused before it is opened.
 */
export async function readLegacyExcelFile(path: string): Promise<LegacyImportResult> {
  const workbook = new ExcelJS.Workbook()
  let size: number
  try {
    size = (await stat(path)).size
  } catch {
    throw new Error(legacyErrorMessage('notAWorkbook'))
  }
  if (size > MAX_WORKBOOK_BYTES) throw new Error(legacyErrorMessage('tooLarge'))
  try {
    await workbook.xlsx.readFile(path)
  } catch {
    throw new Error(legacyErrorMessage('notAWorkbook'))
  }
  return readLegacyWorkbook(workbook, basename(path))
}

/** The owner's workbook of a year is about 1 MB; anything far larger is not it (and would fill the memory). */
export const MAX_WORKBOOK_BYTES = 30 * 1024 * 1024

/** Import of the old Excel workbook: open dialog, then readLegacyExcelFile. */
export function legacyHandlers(): Pick<HandlerMap, 'pickLegacyExcel'> {
  return {
    pickLegacyExcel: async () => {
      const path = await askOpenPath({
        properties: ['openFile'],
        filters: [{ name: 'Excel', extensions: ['xlsx', 'xlsm'] }]
      })
      return path ? readLegacyExcelFile(path) : null
    }
  }
}
