import { cleanPayouts, cleanPayoutSkips, payoutOfMonth } from '../../rules/flextimePayout'
import type { AppData, FlextimePayout, FlextimeSettings, IsoDate } from '../../types'
import { entriesInRange } from '../../rules/context'
import { hasAnyData } from './days'
import type { PayoutRowsResult } from './payoutRows'

/**
 * Where the imported chain meets TimeLedger's own flextime period, and the
 * payout rows of both put together.
 */

/**
 * The first date whose flextime balance must stay as it is: the old start
 * date, when TimeLedger has anything from it on (a day or a flextime
 * correction). Null when nothing is there to keep (a fresh installation).
 */
export function protectedFromOf(data: AppData): IsoDate | null {
  const { startDate } = data.settings.flextime
  const far = '9999-12-31'
  const hasDay = entriesInRange(data, startDate, far).some(hasAnyData)
  const hasCorrection = data.adjustments.flextime.some((a) => a.date >= startDate)
  return hasDay || hasCorrection ? startDate : null
}

/**
 * The imported rows (all before `junctionMonth`) followed by the old rows from
 * `junctionMonth` on: the old payout of that month is restated there when the
 * imported rows end with another amount, so every month from the junction on
 * pays exactly what it paid before. Old months without payout from the
 * junction on stay; older ones (before the old start date they did nothing)
 * give way to the imported ones.
 */
export function mergedPayouts(
  old: FlextimeSettings,
  imported: PayoutRowsResult,
  junctionMonth: string
): { payouts: FlextimePayout[]; payoutSkips: string[] } {
  const oldRows = cleanPayouts(old.payouts)
  const rows = [...imported.rows]
  const lastHc = rows.length > 0 ? rows[rows.length - 1]!.hcPerMonth : 0
  const oldHc = payoutOfMonth(oldRows, junctionMonth)
  if (oldHc !== lastHc) rows.push({ fromMonth: junctionMonth, hcPerMonth: oldHc })
  for (const r of oldRows) if (r.fromMonth > junctionMonth) rows.push(r)
  // A row that repeats the amount before it changes nothing: leave it out.
  const payouts = rows.filter((r, i) => i === 0 || r.hcPerMonth !== rows[i - 1]!.hcPerMonth)
  const oldSkips = cleanPayoutSkips(old.payoutSkips).filter((m) => m >= junctionMonth)
  return { payouts, payoutSkips: cleanPayoutSkips([...imported.skips, ...oldSkips]) }
}
