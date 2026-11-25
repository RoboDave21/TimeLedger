import { addDays, endOfMonth } from '../../calendar/dates'
import type { Hc, StatementLabelKind, StatementPeriod } from '../../types'
import type { FlexMonth, KeptPeriod, TransferRow, VacationMonth, YearCounts } from './types'

/**
 * SAP's own balances over the months: the flextime chain (each month's start,
 * end and transfers, and the step to the next month's start), the remaining
 * vacation with its jumps, short-time days and the recognised labels.
 */

const TOLERANCE_HC = 1
/** "At the start of the business year flextime was reset to 40 h and the rest paid out." */
const RESET_HC = 4000
/** A payout is booked on one of the month's last days. */
const PAYOUT_DAYS_BEFORE_END = 3

const near = (a: Hc, b: Hc): boolean => Math.abs(a - b) <= TOLERANCE_HC

/** Balance after each date: SAP's start + day changes (which hold that day's transfers) + transfers without a day line. */
function balanceAt(p: StatementPeriod, date: string): Hc | null {
  if (p.flexStartHc === null) return null
  const listed = new Set(p.days.map((d) => d.date))
  let hc = p.flexStartHc
  for (const d of p.days) if (d.date <= date) hc += d.flexHc ?? 0
  for (const t of p.transfers) if (t.from <= date && !listed.has(t.from)) hc += t.hc
  return hc
}

function transferRows(p: StatementPeriod): TransferRow[] {
  return p.transfers.map((t) => {
    const after = balanceAt(p, t.from)
    const monthEnd = endOfMonth(t.from)
    const kind =
      after !== null && near(after, RESET_HC)
        ? 'resetTo40'
        : t.hc < 0 && t.from >= addDays(monthEnd, -PAYOUT_DAYS_BEFORE_END)
          ? 'payout'
          : 'other'
    return { date: t.from, hc: t.hc, balanceAfterHc: after, kind }
  })
}

export function flexChain(kept: readonly KeptPeriod[]): FlexMonth[] {
  return kept.map(({ period: p }, i) => {
    const end = balanceAt(p, p.to)
    const next = kept[i + 1]?.period
    let step: FlexMonth['next'] = null
    if (
      next &&
      next.from === addDays(p.to, 1) &&
      p.flexEndHc !== null &&
      next.flexStartHc !== null
    ) {
      const gapHc = next.flexStartHc - p.flexEndHc
      const kind = near(gapHc, 0)
        ? 'continues'
        : near(next.flexStartHc, RESET_HC)
          ? 'resetTo40'
          : 'other'
      step = { gapHc, kind }
    }
    return {
      month: p.from.slice(0, 7),
      startHc: p.flexStartHc,
      endHc: p.flexEndHc,
      ownMismatchHc: end !== null && p.flexEndHc !== null ? end - p.flexEndHc : null,
      transfers: transferRows(p),
      next: step
    }
  })
}

export function vacationTrack(kept: readonly KeptPeriod[]): VacationMonth[] {
  let before: Hc | null = null
  return kept.map(({ period: p }) => {
    const remainingHc = p.vacationRemainingHc
    const jumpHc =
      remainingHc !== null && before !== null && remainingHc - before > TOLERANCE_HC
        ? remainingHc - before
        : null
    if (remainingHc !== null) before = remainingHc
    return { month: p.to.slice(0, 7), remainingHc, jumpHc }
  })
}

export function shortTimeByMonth(
  kept: readonly KeptPeriod[]
): Record<string, { days: number; kuaHc: Hc | null }> {
  const out: Record<string, { days: number; kuaHc: Hc | null }> = {}
  for (const { period } of kept) {
    const days = period.days.filter((d) => !d.provisional && d.wholeDay === 'shortTime').length
    const kuaHc = period.shortTimeHc ?? null
    if (days > 0 || (kuaHc ?? 0) !== 0) out[period.from.slice(0, 7)] = { days, kuaHc }
  }
  return out
}

export function yearCounts(kept: readonly KeptPeriod[]): YearCounts[] {
  const years = new Map<string, YearCounts>()
  for (const { period } of kept) {
    for (const d of period.days) {
      if (d.provisional) continue
      const key = d.date.slice(0, 4)
      const y = years.get(key) ?? {
        year: key,
        shortTimeDays: 0,
        labelDays: { businessTrip: 0, passiveTravel: 0, training: 0 }
      }
      years.set(key, y)
      if (d.wholeDay === 'shortTime') y.shortTimeDays++
      for (const k of d.labelKinds ?? ([] as StatementLabelKind[])) y.labelDays[k]++
    }
  }
  return [...years.values()].sort((a, b) => (a.year < b.year ? -1 : 1))
}
