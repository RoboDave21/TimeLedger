import type { BookingColumn, BookingLine, BookingSettings } from '../types'
import { formatHc } from '../util/hc'

/**
 * "Copy for SAP": the booking table as tab-separated text that can be pasted
 * straight into the SAP time sheet grid (rows "\r\n", cells "\t").
 */

/** All columns in canonical SAP order. */
export const BOOKING_COLUMNS: BookingColumn[] = [
  'name',
  'sendingCostCenter',
  'activityType',
  'receiver',
  'hours',
  'unit',
  'personnelNo',
  'text'
]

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

export function bookingToTsv(
  lines: BookingLine[],
  booking: BookingSettings,
  labels: Record<BookingColumn, string> = BOOKING_COLUMN_LABELS
): string {
  const columns = BOOKING_COLUMNS.filter((c) => booking.copyColumns.includes(c))
  const rows: string[] = []
  if (booking.includeHeaderRow) rows.push(columns.map((c) => labels[c]).join('\t'))
  for (const line of lines) rows.push(columns.map((c) => bookingCell(line, c, booking)).join('\t'))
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
