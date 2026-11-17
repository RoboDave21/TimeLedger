import { addMonths, endOfMonth, maxDate } from '../calendar/dates'
import type { FlextimePayout, FlextimeSettings, Hc, IsoDate } from '../types'

/**
 * Monthly flextime payout (Settings > Flextime > Monthly payout): from a row's
 * month on, its hours are taken off the flextime balance at the end of every
 * month, until the next row's month (a row with 0 h stops it). This is the
 * "Umbuchung: GLZ-Saldo 10,00-" SAP books on the last day of each month for an
 * overtime arrangement. A month listed in `payoutSkips` was not paid out:
 * nothing is taken off at its end. See docs/features/time-rules.md.
 */

/** Largest payout per month: 200 hours. */
export const MAX_PAYOUT_HC = 20000

const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/

export function isPayoutMonth(month: unknown): month is string {
  return typeof month === 'string' && MONTH.test(month)
}

export function isValidPayout(p: unknown): p is FlextimePayout {
  if (typeof p !== 'object' || p === null) return false
  const { fromMonth, hcPerMonth } = p as Record<string, unknown>
  return (
    isPayoutMonth(fromMonth) &&
    Number.isInteger(hcPerMonth) &&
    (hcPerMonth as number) >= 0 &&
    (hcPerMonth as number) <= MAX_PAYOUT_HC
  )
}

/**
 * The usable rows, sorted by month, one per month (the later one of two wins).
 * Rows of a damaged settings file are dropped, never thrown at.
 */
export function cleanPayouts(list: unknown): FlextimePayout[] {
  if (!Array.isArray(list)) return []
  const byMonth = new Map<string, FlextimePayout>()
  for (const p of list) {
    if (isValidPayout(p))
      byMonth.set(p.fromMonth, { fromMonth: p.fromMonth, hcPerMonth: p.hcPerMonth })
  }
  return [...byMonth.values()].sort((a, b) => (a.fromMonth < b.fromMonth ? -1 : 1))
}

/** The usable skipped months ("YYYY-MM"), sorted, each once; damaged entries are dropped. */
export function cleanPayoutSkips(list: unknown): string[] {
  if (!Array.isArray(list)) return []
  return [...new Set(list.filter(isPayoutMonth))].sort()
}

/** The skipped months with `month` added (`skipped`) or taken out; damaged entries dropped. */
export function withPayoutSkip(list: unknown, month: string, skipped: boolean): string[] {
  const rest = cleanPayoutSkips(list).filter((m) => m !== month)
  return skipped && isPayoutMonth(month) ? [...rest, month].sort() : rest
}

/** Hours paid out at the end of `month` ("YYYY-MM"); 0 before the first row. */
export function payoutOfMonth(payouts: readonly FlextimePayout[], month: string): Hc {
  let hc = 0
  for (const p of cleanPayouts(payouts)) if (p.fromMonth <= month) hc = p.hcPerMonth
  return hc
}

export interface PayoutEvent {
  /** The month end the payout is booked on. */
  date: IsoDate
  /** Hours taken off the balance (positive). */
  hc: Hc
}

/** The payout of one month end, whether it is skipped or not. */
export interface MonthPayout extends PayoutEvent {
  /** The month is in `payoutSkips`: nothing is taken off. */
  skipped: boolean
}

/**
 * The payout due at the end of `month` ("YYYY-MM") by the rows (skipped or
 * not), or null when no row with hours covers it or the month end lies
 * before the flextime start date (Timesheet month panel, Settings).
 */
export function monthPayout(flextime: FlextimeSettings, month: string): MonthPayout | null {
  if (!isPayoutMonth(month)) return null
  const hc = payoutOfMonth(flextime.payouts, month)
  const date = endOfMonth(`${month}-01`)
  if (hc <= 0 || date < flextime.startDate) return null
  return { date, hc, skipped: cleanPayoutSkips(flextime.payoutSkips).includes(month) }
}

/**
 * Every payout booked from `from` to `to` (both included), on or after the
 * flextime start date: one per month end that a row with hours covers and
 * that is not a skipped month.
 */
export function payoutsBetween(
  flextime: FlextimeSettings,
  from: IsoDate,
  to: IsoDate
): PayoutEvent[] {
  const rows = cleanPayouts(flextime.payouts)
  if (rows.length === 0) return []
  // Month ends before the first row's month never pay out: start there.
  const start = maxDate(maxDate(from, flextime.startDate), `${rows[0]!.fromMonth}-01`)
  const skips = new Set(cleanPayoutSkips(flextime.payoutSkips))
  const out: PayoutEvent[] = []
  for (
    let end = endOfMonth(start);
    end <= to;
    end = endOfMonth(addMonths(`${end.slice(0, 7)}-01`, 1))
  ) {
    const month = end.slice(0, 7)
    const hc = payoutOfMonth(rows, month)
    if (hc > 0 && !skips.has(month)) out.push({ date: end, hc })
  }
  return out
}
