import type { Worksheet } from 'exceljs'
import type { Holiday, LegacyImportWarning, Profile } from '@shared/types'
import { cellAt, dateOf, textOf } from './cellValue'
import { CONFIG_SHEET, HOLIDAY_SHEET } from './layout'

/** Holidays ("Feiertage") and profile ("Config & SAP buchen") of the old workbook. */

/** A row with a date but no name is skipped and warned (`warnings`). */
export function readHolidays(
  ws: Worksheet | undefined,
  warnings: LegacyImportWarning[] = []
): Holiday[] {
  if (!ws) return []
  const out: Holiday[] = []
  for (let row = HOLIDAY_SHEET.firstRow; row <= HOLIDAY_SHEET.lastRow; row++) {
    const date = dateOf(cellAt(ws, row, HOLIDAY_SHEET.dateColumn))
    const name = textOf(cellAt(ws, row, HOLIDAY_SHEET.nameColumn))
    if (date && name === '') warnings.push({ code: 'holidayWithoutName', date })
    if (date && name !== '' && !out.some((h) => h.date === date)) out.push({ date, name })
  }
  return out.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0))
}

/** Only fields that hold a value. The cost center is also the activity type. */
export function readProfile(ws: Worksheet | undefined, firstName: string): Partial<Profile> {
  const profile: Partial<Profile> = {}
  if (firstName !== '') profile.firstName = firstName
  if (!ws) return profile
  const at = (cell: { row: number; column: number }): string =>
    textOf(cellAt(ws, cell.row, cell.column))
  const lastName = at(CONFIG_SHEET.lastName)
  const personnelNo = at(CONFIG_SHEET.personnelNo)
  const costCenter = at(CONFIG_SHEET.costCenter)
  if (lastName !== '') profile.lastName = lastName
  if (personnelNo !== '') profile.personnelNo = personnelNo
  if (costCenter !== '') {
    profile.costCenter = costCenter
    profile.activityType = costCenter
  }
  return profile
}
