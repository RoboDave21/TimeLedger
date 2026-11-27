import type { CellValue, Worksheet } from 'exceljs'
import { isValidIsoDate, toIsoDate } from '@shared/calendar'
import type { ClockMinutes, IsoDate } from '@shared/types'

/**
 * Reading single cells of an exceljs worksheet into plain values. Handles the
 * exceljs pitfalls in one place:
 *  - formula cells are objects with a `result`
 *  - rich text is `{ richText: [{ text }] }`, hyperlinks `{ text, hyperlink }`
 *  - dates and times are `Date` objects in UTC (read with getUTC..., never local);
 *    time-only cells are dates on 1899-12-30, some times are plain day fractions
 * No `Date` ever leaves this file: dates become IsoDate, times ClockMinutes.
 */

export type Plain = string | number | boolean | Date | null

/** Unwraps formula, rich text and hyperlink values; errors and empty become null. */
export function plain(value: CellValue | undefined): Plain {
  if (value === null || value === undefined) return null
  if (value instanceof Date) return value
  if (typeof value !== 'object') return value
  if ('richText' in value) return value.richText.map((part) => part.text).join('')
  if ('result' in value) return plain(value.result as CellValue)
  if ('formula' in value || 'sharedFormula' in value) return null
  if ('text' in value && typeof value.text === 'string') return value.text
  return null
}

export function cellAt(ws: Worksheet, row: number, column: number): Plain {
  return plain(ws.getRow(row).getCell(column).value)
}

/**
 * A formula cell that gives no value: an Excel error ("#DIV/0!", "#REF!") or
 * a formula without a saved result (the file was not calculated before it
 * was saved). `plain` reads both as empty, so they are asked here and said.
 */
export type FormulaProblem = { kind: 'error'; error: string } | { kind: 'noResult' }

export function formulaProblemAt(
  ws: Worksheet,
  row: number,
  column: number
): FormulaProblem | null {
  const value = ws.getRow(row).getCell(column).value
  if (value === null || typeof value !== 'object' || value instanceof Date) return null
  if ('error' in value) return { kind: 'error', error: String(value.error) }
  if (!('formula' in value) && !('sharedFormula' in value)) return null
  const result = 'result' in value ? value.result : undefined
  if (result === undefined) return { kind: 'noResult' }
  if (result !== null && typeof result === 'object' && 'error' in result)
    return { kind: 'error', error: String(result.error) }
  return null
}

/** The row numbers of a sheet that hold something, from `first` on (empty rows are never created). */
export function usedRows(ws: Worksheet, first: number): number[] {
  const rows: number[] = []
  ws.eachRow({ includeEmpty: false }, (_row, n) => {
    if (n >= first) rows.push(n)
  })
  return rows
}

/** Text with runs of whitespace collapsed; numbers become their digits; else ''. */
export function textOf(value: Plain): string {
  if (typeof value === 'string') return value.replace(/\s+/g, ' ').trim()
  if (typeof value === 'number' && Number.isFinite(value)) return String(value)
  return ''
}

export function numberOf(value: Plain): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null
}

/** Excel's day 0 is 1899-12-30 (serial numbers count days from there). */
const EXCEL_EPOCH_MS = Date.UTC(1899, 11, 30)
const DAY_MS = 86_400_000
/** Serial numbers below this (1950-01-01) are not taken as dates. */
const MIN_DATE_SERIAL = 18_264

/** A date cell (Date or serial number) as IsoDate. */
export function dateOf(value: Plain): IsoDate | null {
  let d: Date | null = null
  if (value instanceof Date) d = value
  else if (typeof value === 'number' && value >= MIN_DATE_SERIAL && value < 2_958_466)
    d = new Date(EXCEL_EPOCH_MS + Math.floor(value) * DAY_MS)
  if (!d || Number.isNaN(d.getTime())) return null
  const iso = toIsoDate(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate())
  return isValidIsoDate(iso) ? iso : null
}

function clampMinutes(min: number): ClockMinutes {
  return Math.min(Math.max(min, 0), 23 * 60 + 59)
}

/** A time cell (Date, day fraction or "hh:mm" text) as ClockMinutes, rounded to the minute. */
export function clockOf(value: Plain): ClockMinutes | null {
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) return null
    const ms =
      value.getTime() - Date.UTC(value.getUTCFullYear(), value.getUTCMonth(), value.getUTCDate())
    return clampMinutes(Math.round(ms / 60_000))
  }
  if (typeof value === 'number' && Number.isFinite(value) && value >= 0 && value < 1) {
    return clampMinutes(Math.round(value * 1440))
  }
  if (typeof value === 'string') {
    const m = /^(\d{1,2}):(\d{2})(?::\d{2})?$/.exec(value.trim())
    if (m && Number(m[1]) <= 23 && Number(m[2]) <= 59) return Number(m[1]) * 60 + Number(m[2])
  }
  return null
}

/**
 * An end time: like `clockOf`, but "24:00" - typed as text, or stored by
 * Excel as one whole day (1.0, a date on 1899-12-31 00:00) - is the end of
 * the day (1440).
 */
export function endClockOf(value: Plain): ClockMinutes | null {
  if (value instanceof Date && value.getTime() === EXCEL_EPOCH_MS + DAY_MS) return 24 * 60
  if (value === 1) return 24 * 60
  if (typeof value === 'string' && /^24:00(:00)?$/.test(value.trim())) return 24 * 60
  return clockOf(value)
}

/** True when a cell holds nothing (null or only whitespace). */
export function isBlank(value: Plain): boolean {
  return value === null || (typeof value === 'string' && value.trim() === '')
}

/** 1 -> "A", 27 -> "AA", 349 -> "MK". */
export function columnLetters(column: number): string {
  let n = column
  let out = ''
  while (n > 0) {
    const rest = (n - 1) % 26
    out = String.fromCharCode(65 + rest) + out
    n = Math.floor((n - 1) / 26)
  }
  return out
}
