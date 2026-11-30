import type { BookingColumn, BookingLine, BookingSettings, SapColumn } from '../types'
import { formatHc } from '../util/hc'

/**
 * "Copy for SAP": the booking lines as tab-separated text that can be pasted
 * straight into SAP's entry grid (rows "\r\n", cells "\t"). Always exactly
 * SAP's seven columns in SAP's order; a column switched off in Settings stays
 * an empty cell, so the paste never shifts. The project name is not a SAP
 * column: the booking table shows it, the copy leaves it out.
 */

/** The columns of SAP's entry grid, in SAP order: every copied row has these seven cells. */
export const SAP_COLUMNS: readonly SapColumn[] = [
  'sendingCostCenter',
  'activityType',
  'receiver',
  'hours',
  'unit',
  'personnelNo',
  'text'
]

/** The booking table's columns: the project name, then the SAP columns. */
export const BOOKING_COLUMNS: readonly BookingColumn[] = ['name', ...SAP_COLUMNS]

/**
 * SAP's own column titles, as in its entry grid and the old booking workbook.
 * The header row of the copy uses them in every UI language, because it goes
 * into SAP; the German UI labels its table with them too.
 */
export const SAP_COLUMN_TITLES: Record<SapColumn, string> = {
  sendingCostCenter: 'Sendestelle',
  activityType: 'SL-ST-Art',
  receiver: 'Empfänger-PSP-Element',
  hours: 'Menge gesamt',
  unit: 'ME',
  personnelNo: 'Personalnummer',
  text: 'Text'
}

/** English column names; the UI passes translated ones (see useBookingColumnLabels). */
export const BOOKING_COLUMN_LABELS: Record<BookingColumn, string> = {
  name: 'Name',
  sendingCostCenter: 'Sending cost center',
  activityType: 'Activity type',
  receiver: 'Receiver',
  hours: 'Hours',
  unit: 'Unit',
  personnelNo: 'Personnel no.',
  text: 'Text'
}

/** One of the seven SAP columns (not the project name)? */
export function isSapColumn(value: unknown): value is SapColumn {
  return (SAP_COLUMNS as readonly unknown[]).includes(value)
}

/**
 * The stored column choice made safe: only SAP columns, in SAP order, each
 * once ("name", part of the copy up to 0.5.4, is dropped). Nothing usable
 * left (no list, or only "name"): all seven.
 */
export function normalizeCopyColumns(stored: unknown): SapColumn[] {
  const list: readonly unknown[] = Array.isArray(stored) ? stored : []
  const picked = SAP_COLUMNS.filter((c) => list.includes(c))
  return picked.length > 0 ? picked : [...SAP_COLUMNS]
}

/** Tabs and line breaks would break the grid, so they become spaces. */
function clean(value: string): string {
  return value.replace(/[\t\r\n]+/g, ' ')
}

/** The name of a line: the project's, with " · <sub-position>" for a sub-position line. */
export function bookingLineName(line: BookingLine): string {
  return line.subPositionName ? `${line.name} · ${line.subPositionName}` : line.name
}

export function bookingCell(
  line: BookingLine,
  column: BookingColumn,
  booking: BookingSettings
): string {
  if (column === 'hours') {
    return formatHc(line.hc, { separator: booking.decimalSeparator, trimZeros: true })
  }
  if (column === 'name') return clean(bookingLineName(line))
  return clean(line[column])
}

/** One copied cell: the value, or empty when the column is switched off in Settings. */
export function sapCell(line: BookingLine, column: SapColumn, booking: BookingSettings): string {
  return booking.copyColumns.includes(column) ? bookingCell(line, column, booking) : ''
}

/** The rows for SAP: always the seven SAP columns; the optional header row has SAP's titles. */
export function bookingToTsv(lines: BookingLine[], booking: BookingSettings): string {
  const rows: string[] = []
  if (booking.includeHeaderRow) rows.push(SAP_COLUMNS.map((c) => SAP_COLUMN_TITLES[c]).join('\t'))
  for (const line of lines) rows.push(SAP_COLUMNS.map((c) => sapCell(line, c, booking)).join('\t'))
  return rows.join('\r\n')
}

/** One column of the table, one value per line (for entering SAP column by column). */
export function bookingColumnToText(
  lines: BookingLine[],
  column: BookingColumn,
  booking: BookingSettings
): string {
  return lines.map((line) => bookingCell(line, column, booking)).join('\r\n')
}
