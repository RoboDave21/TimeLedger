import type { Adjustment, Hc, IsoDate, SapMonthBalance } from '../types'

/**
 * Flextime and vacation over the years, TimeLedger next to SAP's stored
 * monthly balances ("Prüfen > Gleitzeit und Urlaub"). Pure data; the screen
 * words it. See docs/features/flextime-vacation-history.md.
 */

/** Same rounding tolerance as the SAP check: 0,01 h. */
export const CHAIN_TOLERANCE_HC = 1

/** One month of TimeLedger's flextime chain, with SAP's month end next to it. */
export interface FlexChainMonth {
  /** "YYYY-MM" */
  month: string
  /** Balance at the end of the day before the month (or the start balance). */
  startHc: Hc
  /** Sum of the days' flextime changes (plus and minus). */
  daysHc: Hc
  /** Hours the monthly payout took off at the month end (positive; 0 = none). */
  payoutHc: Hc
  /** A payout row covers the month, but the month is in "months without payout". */
  payoutSkipped: boolean
  /** Corrections "reset to 40 h" dated in the month. */
  resetHc: Hc
  /** Every other flextime correction dated in the month. */
  otherHc: Hc
  resets: Adjustment[]
  others: Adjustment[]
  /** startHc + daysHc - payoutHc + resetHc + otherHc (= the balance at the month end). */
  endHc: Hc
  /** SAP's stored balances of the month; null = no statement for it. */
  sap: SapMonthBalance | null
  /** SAP's month end comparable to `endHc` (see `sapMonthEnd`); null = SAP has none. */
  sapEndHc: Hc | null
  /** sapEndHc - endHc beyond the tolerance, else 0; null = nothing to compare. */
  diffHc: Hc | null
  /** How much the difference changed in this month against the month before it (0 = none). */
  stepHc: Hc
  /**
   * SAP's printed month end and the next month's opening disagree and no
   * payout or correction TimeLedger knows explains it: both figures, and the
   * month is not compared (`readSapMonthEnd`).
   */
  sapUnclear?: { printedHc: Hc; nextStartHc: Hc }
}

/** A calendar year of the chain: sums of its months. */
export interface FlexChainYear {
  year: number
  months: FlexChainMonth[]
  startHc: Hc
  daysHc: Hc
  payoutHc: Hc
  resetHc: Hc
  otherHc: Hc
  endHc: Hc
  /** The last month of the year SAP has a month end for (null = none). */
  last: FlexChainMonth | null
  /** Months whose balance differs from SAP's. */
  differingMonths: number
  /** Months where SAP's month end and next opening disagree (`sapUnclear`). */
  unclearMonths: number
}

/** A month in which the difference to SAP arose or changed. */
export interface ChainCause {
  month: string
  /** SAP - TimeLedger, arisen in this month. */
  stepHc: Hc
}

export interface FlexChain {
  /** First and last month shown ("YYYY-MM"). */
  first: string
  last: string
  months: FlexChainMonth[]
  years: FlexChainYear[]
  /** Months with a stored SAP balance in the range. */
  sapMonths: number
  causes: ChainCause[]
}

/** One vacation year, TimeLedger next to SAP's remaining vacation. */
export interface VacationChainYear {
  /** Calendar year the vacation year starts in (the carry-over key). */
  startYear: number
  from: IsoDate
  to: IsoDate
  /** First month of the year SAP has (set when it is not the year's first month). */
  sapFrom: string | null
  /** Month whose end is compared (the year's last month SAP has); null = none. */
  sapMonth: string | null
  /** Last day compared: the end of `sapMonth` (the year's end for a complete year). */
  compareDate: IsoDate
  /** The vacation year has not ended yet (today lies in it or before it). */
  running: boolean
  carryOverHc: Hc
  entitlementHc: Hc
  /** Vacation corrections dated from the year's start up to `compareDate`. */
  adjustmentHc: Hc
  adjustments: Adjustment[]
  /** Vacation hours of the days up to `compareDate`. */
  takenHc: Hc
  /** carryOver + entitlement + adjustments - taken (= remaining vacation at `compareDate`). */
  restHc: Hc
  sapRestHc: Hc | null
  /** sapRestHc - restHc beyond the tolerance, else 0; null = nothing to compare. */
  diffHc: Hc | null
}
