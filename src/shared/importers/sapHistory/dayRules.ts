import {
  creditedOf,
  creditedWith,
  findCreditReason,
  REASON_TOLERANCE_HC,
  type CreditReason,
  type CreditReasonInput
} from '../../rules/creditReason'
import type { DayContext } from '../../rules/context'
import type { DayComputed } from '../../rules/dayComputation'
import type { Hc, StatementDay } from '../../types'
import { stampingIntervals } from '../sapStatement/dayFix'
import type { DiffReason } from './types'

/**
 * One stamped SAP day against TimeLedger's rules: the day's stampings become
 * intervals as "Take times from SAP" does, TimeLedger credits them with the
 * given settings, and a differing day gets its most likely reason. The
 * reason search is shared with the app (`rules/creditReason.ts`); here it is
 * only counted by kind.
 */

export interface DayRuleResult {
  sapHc: Hc
  appHc: Hc
  day: DayComputed
  reason: DiffReason | null
  /** Credited with that rule edge left out (to see whether SAP cut nothing there). */
  noEndHc: Hc
  noStartHc: Hc
}

const REASON_KIND: Record<CreditReason['kind'], DiffReason> = {
  coreTime: 'coreTime',
  frameEnd: 'afterFrame',
  frameStart: 'beforeFrame',
  break: 'breakDeduction',
  frameCut: 'other',
  unknown: 'other'
}

/** Compare one stamped, final SAP day; `kzvHc` = SAP's core-time violation of that day. */
export function compareDayRules(sap: StatementDay, ctx: DayContext, kzvHc: Hc): DayRuleResult {
  const input: CreditReasonInput = {
    date: sap.date,
    entry: { date: sap.date, intervals: stampingIntervals(sap), allocations: [] },
    ctx,
    sapHc: sap.creditedHc ?? 0,
    coreViolationHc: kzvHc
  }
  const day = creditedWith(input)
  const appHc = creditedOf(day)
  const differs = Math.abs(input.sapHc - appHc) > REASON_TOLERANCE_HC
  return {
    sapHc: input.sapHc,
    appHc,
    day,
    reason: differs ? REASON_KIND[findCreditReason(input).kind] : null,
    noEndHc: creditedOf(creditedWith(input, { frameEnd: null })),
    noStartHc: creditedOf(creditedWith(input, { frameStart: null }))
  }
}
