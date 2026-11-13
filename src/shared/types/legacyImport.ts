import type { Absence, TimeInterval } from './day'
import type { Holiday } from './ledger'
import type { Profile } from './settings'
import type { Hc, IsoDate } from './units'

/**
 * Result of reading the user's old Excel workbook ("Stundenaufzeichnung ...xlsx").
 * Produced in the main process, previewed and applied in the renderer.
 * Projects are referenced by a temporary `key` because real ids are assigned on apply.
 */

export type LegacyCategoryKey = 'costCenter' | 'development' | 'execution' | 'offer' | 'other'

export interface LegacyImportProject {
  key: string
  name: string
  code: string
  categoryKey: LegacyCategoryKey
  archived: boolean
}

export interface LegacyImportDay {
  date: IsoDate
  intervals: TimeInterval[]
  absence?: Absence
  workedOverrideHc?: Hc
  note?: string
  allocations: { projectKey: string; hc: Hc }[]
}

export interface LegacyImportResult {
  fileName: string
  year: number
  profile: Partial<Profile>
  /** Flextime balance at the start of the year, if found. */
  flextimeStartBalanceHc?: Hc
  projects: LegacyImportProject[]
  days: LegacyImportDay[]
  holidays: Holiday[]
  /** Human readable notes about anything that could not be imported cleanly. */
  warnings: string[]
}
