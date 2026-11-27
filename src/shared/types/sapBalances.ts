import type { Hc, IsoDate } from './units'

/**
 * SAP's own balances of one month as its time statement prints them, kept so
 * that "Prüfen > Gleitzeit und Urlaub" can always show TimeLedger next to SAP
 * over all years (written by the import of old SAP time statements). Read
 * values only: nothing is computed from them.
 * See docs/features/sap-old-years-import.md.
 */
export interface SapMonthBalance {
  /** "YYYY-MM": the month of the evaluation period's first day. */
  month: string
  /** "GLZ-Saldo Vorperiode": flextime balance before the month. */
  flexStartHc: Hc | null
  /** "GLZ-Saldo akt. Periode": flextime balance at the month end as printed. */
  flexEndHc: Hc | null
  /** "Resturlaub" at the month end. */
  vacationRemainingHc: Hc | null
  /** "gedruckt am" of the print the values come from (a later print wins). */
  printed: IsoDate | null
  /**
   * Only when the remaining vacation comes from another (older) print than
   * `printed`: a late reprint shows no remaining vacation, so it is taken from
   * the print of back then (`sapStatement/reprints.ts`).
   */
  vacationPrinted?: IsoDate
}

/** Stored as sapBalances.json, keyed by month ("2019-03"). `{}` when nothing was imported. */
export type SapBalancesDoc = Record<string, SapMonthBalance>
