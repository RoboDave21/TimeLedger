import { addDays, addMonths, endOfMonth } from '../../calendar/dates'
import type { Hc, IsoDate, StatementPeriod, StatementTransfer } from '../../types'
import type { PayoutCandidate } from './payoutRows'

/**
 * SAP's own flextime figures for the chain: what a transfer is (monthly
 * payout, reset to 40 h, other - as the history analysis tells them apart),
 * SAP's balance at a date inside a period, and what SAP paid out at each
 * month end (printed transfers, or the step down to the next month's start
 * when SAP does not print the payout).
 */

/** "At the start of the business year flextime was reset to 40 h and the rest paid out." */
export const RESET_HC = 4000
/** Same rounding tolerance as everywhere: 0,01 h. */
export const TOL_HC = 1
/** A payout is booked on one of the month's last days. */
const PAYOUT_DAYS_BEFORE_END = 3

export const near = (a: Hc, b: Hc): boolean => Math.abs(a - b) <= TOL_HC

/** SAP's balance at the end of `date`: its start + day changes (with their transfers) + transfers without a day line. */
export function sapBalanceAt(p: StatementPeriod, date: IsoDate): Hc | null {
  if (p.flexStartHc === null) return null
  const listed = new Set(p.days.map((d) => d.date))
  let hc = p.flexStartHc
  for (const d of p.days) if (d.date <= date && !d.provisional) hc += d.flexHc ?? 0
  for (const t of p.transfers) if (t.from <= date && !listed.has(t.from)) hc += t.hc
  return hc
}

export type TransferKind = 'payout' | 'resetTo40' | 'other'

export function transferKind(p: StatementPeriod, t: StatementTransfer): TransferKind {
  const after = sapBalanceAt(p, t.from)
  if (after !== null && near(after, RESET_HC)) return 'resetTo40'
  const late = t.from >= addDays(endOfMonth(t.from), -PAYOUT_DAYS_BEFORE_END)
  return t.hc < 0 && late ? 'payout' : 'other'
}

/** The kept period that starts on the first day of `month`, if any. */
export function periodOfMonth(
  periods: readonly StatementPeriod[],
  month: string
): StatementPeriod | undefined {
  return periods.find((p) => p.from.slice(0, 7) === month)
}

/** Every month "YYYY-MM" from `first` to `last`, both included. */
export function monthsBetween(first: string, last: string): string[] {
  const out: string[] = []
  for (let m = `${first}-01`; m.slice(0, 7) <= last; m = addMonths(m, 1)) out.push(m.slice(0, 7))
  return out
}

/** What SAP paid out at the end of `month` (see PayoutCandidate); `limit` = first date not imported. */
export function payoutCandidate(
  periods: readonly StatementPeriod[],
  month: string,
  limit: IsoDate | null
): PayoutCandidate {
  const p = periodOfMonth(periods, month)
  if (!p) return { month, hc: null }
  const printed = p.transfers
    .filter((t) => (limit === null || t.from < limit) && transferKind(p, t) === 'payout')
    .reduce((sum, t) => sum - t.hc, 0)
  if (printed > 0) return { month, hc: printed, printed: true }
  const next = periods.find((n) => n.from === addDays(p.to, 1))
  if (!next || p.flexEndHc === null || next.flexStartHc === null) return { month, hc: null }
  const step = next.flexStartHc - p.flexEndHc
  if (near(next.flexStartHc, RESET_HC) && !near(step, 0)) return { month, hc: null }
  return { month, hc: step < -TOL_HC ? -step : 0 }
}
