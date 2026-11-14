import { addDays, eachDay } from '../calendar/dates'
import type { AppData, DateRange, Hc, IsoDate } from '../types'
import { entriesInRange, getDayEntry, makeDayContext } from './context'
import { computeDay } from './dayComputation'
import { payoutsBetween } from './flextimePayout'

/**
 * Flextime ("GLZ") balance: start balance + every day's flexDeltaHc from the
 * start date on + manual flextime adjustments. Days without a stored entry have
 * a delta of 0, so only stored entries need to be computed. The monthly payout
 * (Settings) is taken off at each month end it covers (`flextimePayout.ts`).
 */

/** Balance at the end of `upTo` (start balance if `upTo` is before the start date). */
export function flextimeBalance(data: AppData, upTo: IsoDate, today: IsoDate): Hc {
  const { startBalanceHc, startDate } = data.settings.flextime
  let balance = startBalanceHc
  if (upTo < startDate) return balance
  const ctx = makeDayContext(data, today)
  for (const entry of entriesInRange(data, startDate, upTo)) {
    balance += computeDay(entry.date, entry, ctx).flexDeltaHc
  }
  for (const adj of data.adjustments.flextime) {
    if (adj.date >= startDate && adj.date <= upTo) balance += adj.hc
  }
  for (const payout of payoutsBetween(data.settings.flextime, startDate, upTo)) {
    balance -= payout.hc
  }
  return balance
}

/** End-of-day balance for every day of the range (one pass after the opening balance). */
export function flextimeSeries(
  data: AppData,
  range: DateRange,
  today: IsoDate
): { date: IsoDate; balanceHc: Hc }[] {
  const { startDate } = data.settings.flextime
  const ctx = makeDayContext(data, today)
  const adjByDate = new Map<IsoDate, Hc>()
  for (const adj of data.adjustments.flextime) {
    adjByDate.set(adj.date, (adjByDate.get(adj.date) ?? 0) + adj.hc)
  }
  for (const payout of payoutsBetween(data.settings.flextime, range.from, range.to)) {
    adjByDate.set(payout.date, (adjByDate.get(payout.date) ?? 0) - payout.hc)
  }
  let balance = flextimeBalance(data, addDays(range.from, -1), today)
  return eachDay(range).map((date) => {
    if (date >= startDate) {
      const entry = getDayEntry(data, date)
      if (entry) balance += computeDay(date, entry, ctx).flexDeltaHc
      balance += adjByDate.get(date) ?? 0
    }
    return { date, balanceHc: balance }
  })
}
