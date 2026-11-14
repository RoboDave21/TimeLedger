import ExcelJS from 'exceljs'
import { basename } from 'node:path'
import { legacyErrorMessage } from '@shared/importers'
import { readLegacyWorkbook } from '../legacy/readWorkbook'
import { askOpenPath } from './dialogs'
import type { HandlerMap } from './types'

/**
 * Import of the old Excel workbook: open dialog, read with exceljs, return the
 * result WITHOUT applying it (the Import screen previews and applies it).
 * Errors carry a code (see @shared/importers legacyError) so the screen can
 * show them in the UI language.
 */
export function legacyHandlers(): Pick<HandlerMap, 'pickLegacyExcel'> {
  return {
    pickLegacyExcel: async () => {
      const path = await askOpenPath({
        properties: ['openFile'],
        filters: [{ name: 'Excel', extensions: ['xlsx', 'xlsm'] }]
      })
      if (!path) return null
      const workbook = new ExcelJS.Workbook()
      try {
        await workbook.xlsx.readFile(path)
      } catch {
        throw new Error(legacyErrorMessage('notAWorkbook'))
      }
      return readLegacyWorkbook(workbook, basename(path))
    }
  }
}
