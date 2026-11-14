import type { Worksheet } from 'exceljs'
import type { LegacyImportProject } from '@shared/types'
import { cellAt, textOf } from './cellValue'
import { HOURS_SHEET, NO_CODE_PREFIX, PROJECT_BLOCKS } from './layout'

/**
 * Projects of the "Stunden" sheet: one per column inside the category blocks,
 * name in row 3, code in row 4. A column without a name is not a project; a
 * hidden column is an archived project.
 */

export function projectKey(column: number): string {
  return `col-${column}`
}

export function columnOfKey(key: string): number {
  return Number(key.replace('col-', ''))
}

function codeOf(text: string): string {
  return text.toLowerCase().startsWith(NO_CODE_PREFIX) ? '' : text
}

export function readProjects(ws: Worksheet): LegacyImportProject[] {
  const out: LegacyImportProject[] = []
  for (const block of PROJECT_BLOCKS) {
    for (let column = block.from; column <= block.to; column++) {
      const name = textOf(cellAt(ws, HOURS_SHEET.projectNameRow, column))
      if (name === '') continue
      out.push({
        key: projectKey(column),
        name,
        code: codeOf(textOf(cellAt(ws, HOURS_SHEET.projectCodeRow, column))),
        categoryKey: block.categoryKey,
        archived: ws.getColumn(column).hidden === true
      })
    }
  }
  return out
}
