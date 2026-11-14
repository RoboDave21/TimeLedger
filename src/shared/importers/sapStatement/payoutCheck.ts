import { payoutsBetween } from '../../rules/flextimePayout'
import type { Adjustment, AppData, Hc, IsoDate, StatementPeriod } from '../../types'
import type { MissingPayout, TransferCheck } from './checkTypes'
import { TOLERANCE_HC } from './compareDay'

/**
 * The statement's flextime transfers ("Umbuchung: GLZ-Saldo") against the
 * monthly payout setting and the flextime corrections:
 * - a month-end transfer of minus that month's payout is covered by the setting;
 * - every other transfer is matched one to one with a correction of the same
 *   date and amount (a covered transfer with such a correction counts twice);
 * - a month end the setting pays out without a covering transfer is "missing",
 *   unless a correction of +payout on that date already cancels it.
 */

const close = (a: Hc, b: Hc): boolean => Math.abs(a - b) <= TOLERANCE_HC

/** Takes the first correction of `date` and amount `hc` out of `pool` and returns its id. */
function takeCorrection(pool: Adjustment[], date: IsoDate, hc: Hc): string | null {
  const i = pool.findIndex((a) => a.date === date && close(a.hc, hc))
  return i < 0 ? null : pool.splice(i, 1)[0]!.id
}

export function checkTransfers(
  data: AppData,
  period: StatementPeriod
): { transfers: TransferCheck[]; missingPayouts: MissingPayout[] } {
  const due = new Map(
    payoutsBetween(data.settings.flextime, period.from, period.to).map((p) => [p.date, p.hc])
  )
  const pool = [...data.adjustments.flextime]
  const transfers = period.transfers.map((transfer) => {
    const payout = due.get(transfer.from)
    const byPayout = payout !== undefined && close(transfer.hc, -payout)
    if (byPayout) due.delete(transfer.from)
    return { transfer, byPayout, correctionId: takeCorrection(pool, transfer.from, transfer.hc) }
  })
  const missingPayouts = [...due].map(([date, hc]) => ({
    date,
    hc,
    cancelId: takeCorrection(pool, date, hc)
  }))
  return { transfers, missingPayouts }
}
