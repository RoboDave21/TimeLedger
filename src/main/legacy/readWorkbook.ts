import type { Workbook } from 'exceljs'
import { legacyErrorMessage } from '@shared/importers'
import type { IsoDate, LegacyImportResult } from '@shared/types'
import { cellAt, columnLetters, isBlank, numberOf, textOf } from './cellValue'
import { readDays } from './readDays'
import { readHolidays, readProfile } from './readExtras'
import { readFirstName, readGfosNotes } from './readGfosNotes'
import { readProjects } from './readProjects'
import { CONFIG_SHEET, GFOS_SHEET, HOLIDAY_SHEET, HOURS_SHEET } from './layout'

/**
 * Turns the old Excel workbook (already loaded by exceljs) into a
 * LegacyImportResult. Nothing is applied here; the renderer previews and
 * applies it. Layout: ./layout.ts and docs/features/legacy-import.md.
 */

/** The year most date rows belong to. */
function mainYear(dates: IsoDate[]): number | null {
  const counts = new Map<number, number>()
  for (const d of dates) {
    const y = Number(d.slice(0, 4))
    counts.set(y, (counts.get(y) ?? 0) + 1)
  }
  let best: number | null = null
  for (const [year, count] of counts) {
    if (best === null || count > (counts.get(best) ?? 0)) best = year
  }
  return best
}

export function readLegacyWorkbook(wb: Workbook, fileName: string): LegacyImportResult {
  const hours = wb.getWorksheet(HOURS_SHEET.name)
  if (!hours) throw new Error(legacyErrorMessage('noHoursSheet'))
  const gfos = wb.getWorksheet(GFOS_SHEET.name)
  const projects = readProjects(hours)
  const { days, dates, warnings } = readDays(hours, projects, readGfosNotes(gfos))
  const sorted = [...dates].sort()
  const result: LegacyImportResult = {
    fileName,
    year: mainYear(dates) ?? new Date().getFullYear(),
    profile: readProfile(wb.getWorksheet(CONFIG_SHEET.name), readFirstName(gfos)),
    projects,
    days: days.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0)),
    holidays: readHolidays(wb.getWorksheet(HOLIDAY_SHEET.name), warnings),
    warnings
  }
  const { row, column } = HOURS_SHEET.flextimeStart
  const startCell = cellAt(hours, row, column)
  const start = numberOf(startCell)
  if (start === null && !isBlank(startCell) && textOf(startCell) !== '')
    warnings.push({
      code: 'unreadableFlextimeStart',
      cell: `${columnLetters(column)}${row}`,
      value: textOf(startCell)
    })
  if (start !== null) {
    result.flextimeStartBalanceHc = Math.round(start * 100)
    if (sorted[0]) result.flextimeStartDate = sorted[0]
  }
  return result
}
