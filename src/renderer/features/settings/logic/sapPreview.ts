/**
 * The preview of one copied line in the SAP booking format section: a sample
 * booking line from the profile and a sample project, turned into the cells
 * "Copy for SAP" would produce with the current settings.
 */
import { BOOKING_COLUMNS, BOOKING_COLUMN_LABELS, bookingCell } from '@shared/booking'
import type { BookingColumn, BookingLine, Hc, Settings } from '@shared/types'

export interface PreviewCell {
  column: BookingColumn
  /** SAP column label as in the header row. */
  label: string
  value: string
}

export interface SampleProject {
  name: string
  code: string
  hc: Hc
}

/** The sample line, using the real profile and booking text. */
export function sampleBookingLine(
  settings: Settings,
  project: SampleProject,
  text: string
): BookingLine {
  const { profile } = settings
  return {
    projectId: 'sample',
    name: project.name,
    sendingCostCenter: profile.costCenter,
    activityType: profile.activityType,
    receiver: project.code,
    hc: project.hc,
    unit: 'h',
    personnelNo: profile.personnelNo,
    text
  }
}

/** The cells of the copied line, only the selected columns, in SAP order. */
export function previewCells(
  settings: Settings,
  line: BookingLine,
  labels: Record<BookingColumn, string> = BOOKING_COLUMN_LABELS
): PreviewCell[] {
  return BOOKING_COLUMNS.filter((c) => settings.booking.copyColumns.includes(c)).map((column) => ({
    column,
    label: labels[column],
    value: bookingCell(line, column, settings.booking)
  }))
}

/** Toggles a column; keeps SAP order and never removes the last one. */
export function toggleColumn(
  columns: BookingColumn[],
  column: BookingColumn,
  on: boolean
): BookingColumn[] {
  if (!on && columns.length === 1 && columns[0] === column) return columns
  const set = new Set(columns)
  if (on) set.add(column)
  else set.delete(column)
  return BOOKING_COLUMNS.filter((c) => set.has(c))
}
