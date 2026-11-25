import { addDays, addMonths, endOfMonth, maxDate } from '../calendar/dates'
import { flextimeBalance } from '../rules/flextime'
import { monthPayout, payoutsBetween } from '../rules/flextimePayout'
import { entriesInRange, makeDayContext } from '../rules/context'
import { computeDay } from '../rules/dayComputation'
import type { Adjustment, AppData, Hc, IsoDate } from '../types'
import type { FlexChain, FlexChainMonth } from './chainTypes'
import { chainCauses, compareMonths, groupYears } from './flexChainSap'

/**
 * TimeLedger's flextime balance month by month over the months SAP has
 * stored balances for (`sapBalances.json`), with SAP's month end next to it.
 * Each month: start + days (plus and minus) - payout + resets + other
 * corrections = end - the same pieces `flextimeBalance` adds up, so every
 * month end equals the balance the top bar and Settings show for that date.
 * Which correction is a "reset to 40 h" is told by the caller (its note
 * comes from the dictionaries). Months before the flextime start date are
 * left out: TimeLedger keeps no balance there.
 */

/** Every month "YYYY-MM" from `first` to `last`, both included. */
function monthList(first: string, last: string): string[] {
  const out: string[] = []
  for (let m = `${first}-01`; m.slice(0, 7) <= last; m = addMonths(m, 1)) out.push(m.slice(0, 7))
  return out
}

function add(map: Map<string, Hc>, key: string, hc: Hc): void {
  map.set(key, (map.get(key) ?? 0) + hc)
}

/** The months of the chain: SAP's first to last stored month, from the flextime start month on. */
export function chainMonths(data: AppData): string[] {
  const stored = Object.keys(data.sapBalances).sort()
  if (stored.length === 0) return []
  const first = maxDate(`${stored[0]}-01`, data.settings.flextime.startDate).slice(0, 7)
  return first > stored.at(-1)! ? [] : monthList(first, stored.at(-1)!)
}

/** TimeLedger's pieces of each month (no SAP yet). */
function appMonths(
  data: AppData,
  months: readonly string[],
  today: IsoDate,
  isReset: (adj: Adjustment) => boolean
): FlexChainMonth[] {
  const { flextime } = data.settings
  const from = maxDate(`${months[0]}-01`, flextime.startDate)
  const to = endOfMonth(`${months.at(-1)}-01`)
  const ctx = makeDayContext(data, today)
  const days = new Map<string, Hc>()
  for (const entry of entriesInRange(data, from, to))
    add(days, entry.date.slice(0, 7), computeDay(entry.date, entry, ctx).flexDeltaHc)
  const payouts = new Map<string, Hc>()
  for (const p of payoutsBetween(flextime, from, to)) add(payouts, p.date.slice(0, 7), p.hc)
  const adjustments = data.adjustments.flextime
    .filter((a) => a.date >= from && a.date <= to)
    .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0))

  let startHc = flextimeBalance(data, addDays(from, -1), today)
  return months.map((month) => {
    const inMonth = adjustments.filter((a) => a.date.slice(0, 7) === month)
    const resets = inMonth.filter(isReset)
    const others = inMonth.filter((a) => !isReset(a))
    const sum = (list: Adjustment[]): Hc => list.reduce((s, a) => s + a.hc, 0)
    const daysHc = days.get(month) ?? 0
    const payoutHc = payouts.get(month) ?? 0
    const resetHc = sum(resets)
    const otherHc = sum(others)
    const endHc = startHc + daysHc - payoutHc + resetHc + otherHc
    const row: FlexChainMonth = {
      month,
      startHc,
      daysHc,
      payoutHc,
      payoutSkipped: monthPayout(flextime, month)?.skipped ?? false,
      resetHc,
      otherHc,
      resets,
      others,
      endHc,
      sap: data.sapBalances[month] ?? null,
      sapEndHc: null,
      diffHc: null,
      stepHc: 0
    }
    startHc = endHc
    return row
  })
}

/**
 * The chain over every month SAP has stored balances for, or null when no
 * SAP balance is stored (or all lie before the flextime start).
 */
export function flexChain(
  data: AppData,
  today: IsoDate,
  isReset: (adj: Adjustment) => boolean
): FlexChain | null {
  const list = chainMonths(data)
  if (list.length === 0) return null
  const months = compareMonths(appMonths(data, list, today, isReset), data.sapBalances)
  return {
    first: list[0]!,
    last: list.at(-1)!,
    months,
    years: groupYears(months),
    sapMonths: months.filter((m) => m.sap !== null).length,
    causes: chainCauses(months)
  }
}
