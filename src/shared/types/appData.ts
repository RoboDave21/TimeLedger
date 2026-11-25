import type { YearDays } from './day'
import type { AdjustmentsDoc, BookingsDoc, HolidaysDoc } from './ledger'
import type { ProjectsDoc } from './project'
import type { SapBalancesDoc } from './sapBalances'
import type { Settings } from './settings'
import type { WeekAllocationsDoc } from './weekAllocations'

/**
 * The named JSON documents in the data folder (besides the per-year day files).
 * File name = `<DocName>.json`.
 */
export interface DocTypes {
  settings: Settings
  projects: ProjectsDoc
  holidays: HolidaysDoc
  adjustments: AdjustmentsDoc
  bookings: BookingsDoc
  /** Week-level project hours (weekAllocations.json); `{}` for data written before it existed. */
  weekAllocations: WeekAllocationsDoc
  /** SAP's monthly balances from imported time statements (sapBalances.json); `{}` before any import. */
  sapBalances: SapBalancesDoc
}

export type DocName = keyof DocTypes

/** Everything the app knows, loaded into memory at startup. */
export interface AppData extends DocTypes {
  /** Day entries per calendar year, keyed by year ("2026"). */
  days: Record<string, YearDays>
}

/**
 * Version of the on-disk data format. Bump + migrate when a breaking change is made.
 *  1: first format
 *  2: sub-positions (projects whose receiver held an AF number + ending became
 *     project + sub-position; see src/main/storage/migrate.ts)
 */
export const DATA_FORMAT_VERSION = 2
