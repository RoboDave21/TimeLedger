import type { FlextimePayout, Hc } from '../../types'

/**
 * The monthly payouts SAP made, turned into as few Settings rows as possible
 * (`settings.flextime.payouts`: "from <month> <hours> per month") plus the
 * months without payout (`payoutSkips`).
 *
 * Input: per month what SAP paid out at its end - a number (0 = nothing was
 * paid), or null when the files cannot tell (a missing month, a reset to
 * 40 h, the last month before the junction): then the current row simply
 * goes on. An isolated amount between two months of one equal amount counts
 * as that amount (the rest of the step becomes a recalculation correction),
 * unless SAP printed it as a transfer (`printed`: a real amount). A month
 * with nothing paid inside a run of payouts becomes a month without payout;
 * three or more such months in a row stop the payout with a 0 h row instead.
 */

export interface PayoutCandidate {
  month: string
  hc: Hc | null
  /** SAP printed the payout as a transfer: the amount is exact, never smoothed. */
  printed?: boolean
}

export interface PayoutRowsResult {
  rows: FlextimePayout[]
  skips: string[]
  /** Hours paid out at each month's end by these rows and skips. */
  paid: Map<string, Hc>
}

/** Below this many months in a row without payout they are skips; from it on a 0 h row. */
const STOP_AFTER_MONTHS = 3

function smoothed(list: readonly PayoutCandidate[]): (Hc | null)[] {
  const values = list.map((c) => c.hc)
  return values.map((v, i) => {
    if (v === null || v === 0 || list[i]!.printed) return v
    const before = values
      .slice(0, i)
      .reverse()
      .find((x) => x !== null && x !== 0)
    const after = values.slice(i + 1).find((x) => x !== null && x !== 0)
    return before !== undefined && before === after && before !== v ? before : v
  })
}

/** How many months from `i` on have an explicit 0. */
function zeroRun(values: readonly (Hc | null)[], i: number): number {
  let n = 0
  while (i + n < values.length && values[i + n] === 0) n++
  return n
}

export function payoutRowsFrom(list: readonly PayoutCandidate[]): PayoutRowsResult {
  const values = smoothed(list)
  const rows: FlextimePayout[] = []
  const skips: string[] = []
  const paid = new Map<string, Hc>()
  let current: Hc = 0
  values.forEach((v, i) => {
    const month = list[i]!.month
    if (v === null) {
      paid.set(month, current)
    } else if (v > 0) {
      if (v !== current) rows.push({ fromMonth: month, hcPerMonth: v })
      current = v
      paid.set(month, v)
    } else {
      // Nothing paid. Inside a run of payouts: a skipped month, or (a long run of
      // such months, decided at its first one) a 0 h row that stops the payout.
      if (current > 0) {
        if (zeroRun(values, i) >= STOP_AFTER_MONTHS) {
          rows.push({ fromMonth: month, hcPerMonth: 0 })
          current = 0
        } else skips.push(month)
      }
      paid.set(month, 0)
    }
  })
  return { rows, skips, paid }
}
