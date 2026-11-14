import type { LegacyCategoryKey } from '@shared/types'

/**
 * Where things are in the old Excel workbook. All numbers are 1-based
 * (column 1 = A, row 1 = row 1), as Excel shows them. This is structure only,
 * no data. Documented in docs/features/legacy-import.md; change it here when
 * the workbook layout changes.
 */

export const HOURS_SHEET = {
  name: 'Stunden',
  projectNameRow: 3,
  projectCodeRow: 4,
  firstDayRow: 7,
  dateColumn: 3,
  /** Column 4 may hold a marker (URL, GLZ, FEI) instead of a start time. */
  markerColumn: 4,
  /** Start/end column pairs of the clock intervals. */
  timePairs: [
    [4, 5],
    [6, 7],
    [8, 9],
    [10, 11]
  ] as const,
  commentColumn: 349,
  /** Flextime balance at the start (decimal hours): cell U3. */
  flextimeStart: { row: 3, column: 21 }
} as const

/** Project columns per category (inclusive ranges). */
export const PROJECT_BLOCKS: readonly {
  categoryKey: LegacyCategoryKey
  from: number
  to: number
}[] = [
  { categoryKey: 'costCenter', from: 25, to: 41 },
  { categoryKey: 'development', from: 43, to: 105 },
  { categoryKey: 'execution', from: 107, to: 225 },
  { categoryKey: 'offer', from: 227, to: 345 },
  { categoryKey: 'other', from: 347, to: 348 }
]

/** Markers in the marker column (compared case-insensitively). */
export const MARKERS = {
  vacation: 'URL',
  flextime: 'GLZ',
  publicHoliday: 'FEI'
} as const

/** A project code starting with this (case-insensitive) means "no code yet". */
export const NO_CODE_PREFIX = 'noch nicht'

export const GFOS_SHEET = {
  name: 'GFOS',
  firstRow: 5,
  dateColumn: 18,
  startColumn: 20,
  noteColumn: 25,
  /** First name: cell W5. */
  firstName: { row: 5, column: 23 }
} as const

export const HOLIDAY_SHEET = {
  name: 'Feiertage',
  firstRow: 4,
  lastRow: 36,
  dateColumn: 2,
  nameColumn: 4
} as const

/** Profile cells I3, I4, I5 (column 9). */
export const CONFIG_SHEET = {
  name: 'Config & SAP buchen',
  lastName: { row: 3, column: 9 },
  personnelNo: { row: 4, column: 9 },
  costCenter: { row: 5, column: 9 }
} as const
