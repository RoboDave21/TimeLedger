/**
 * The preview of one copied line in the SAP booking format section: a booking
 * line built with the real `bookingLine` (the same function "Copy for SAP"
 * uses) from the profile, a real project and its category, turned into the
 * cells "Copy for SAP" would produce with the current settings. So the
 * preview shows exactly what the copy gives, " - project" suffix included.
 */
import { SAP_COLUMNS, SAP_COLUMN_TITLES, bookingLine, sapCell } from '@shared/booking'
import type { BookingLine, Category, Hc, Project, SapColumn, Settings } from '@shared/types'

export interface PreviewCell {
  column: SapColumn
  /** SAP's column title, as in the copied header row. */
  label: string
  /** The copied value; empty for a column switched off. */
  value: string
  /** Switched off in Settings: copied as an empty cell. */
  off: boolean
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

/**
 * The cells of the copied line exactly as pasted: all seven SAP columns in
 * SAP order with SAP's titles, a column switched off as an empty cell (`off`).
 */
export function previewCells(settings: Settings, line: BookingLine): PreviewCell[] {
  return SAP_COLUMNS.map((column) => ({
    column,
    label: SAP_COLUMN_TITLES[column],
    value: sapCell(line, column, settings.booking),
    off: !settings.booking.copyColumns.includes(column)
  }))
}

/** Toggles a column; keeps SAP order and never removes the last one. */
export function toggleColumn(columns: SapColumn[], column: SapColumn, on: boolean): SapColumn[] {
  if (!on && columns.length === 1 && columns[0] === column) return columns
  const set = new Set(columns)
  if (on) set.add(column)
  else set.delete(column)
  return SAP_COLUMNS.filter((c) => set.has(c))
}
