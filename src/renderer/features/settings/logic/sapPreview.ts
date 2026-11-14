/**
 * The preview of one copied line in the SAP booking format section: a booking
 * line built with the real `bookingLine` (the same function "Copy for SAP"
 * uses) from the profile, a real project and its category, turned into the
 * cells "Copy for SAP" would produce with the current settings. So the
 * preview shows exactly what the copy gives, " - project" suffix included.
 */
import { BOOKING_COLUMNS, BOOKING_COLUMN_LABELS, bookingCell, bookingLine } from '@shared/booking'
import type { BookingColumn, BookingLine, Category, Hc, Project, Settings } from '@shared/types'

export interface PreviewCell {
  column: BookingColumn
  /** SAP column label as in the header row. */
  label: string
  value: string
}

/** Hours of the sample line: 8.5 h. */
export const SAMPLE_HC: Hc = 850

/**
 * The project the preview uses: the first active project with a code, else a
 * stand-in with `fallbackName` and no code. Returned with its category.
 */
export function sampleProject(
  projects: Project[],
  categories: Category[],
  fallbackName: string
): { project: Project; category: Category | undefined } {
  const project = projects.find((p) => p.status === 'active' && p.code.trim() !== '') ?? {
    id: 'sample',
    name: fallbackName,
    code: '',
    categoryId: '',
    status: 'active' as const,
    pinned: false,
    createdAt: ''
  }
  return { project, category: categories.find((c) => c.id === project.categoryId) }
}

/** The sample line, exactly as a booking of `period` would produce it. */
export function sampleBookingLine(
  settings: Settings,
  periodLabel: string,
  sample: { project: Project; category: Category | undefined },
  hc: Hc = SAMPLE_HC
): BookingLine {
  return bookingLine(settings, periodLabel, sample.project, sample.category, hc)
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
