import type { DayContext } from '../../rules/context'
import {
  creditedOf,
  creditedWith,
  findCreditReason,
  REASON_TOLERANCE_HC,
  type CreditReasonInput
} from '../../rules/creditReason'
import type { AbsenceType, DayEntry, Hc, StatementDay } from '../../types'
import { SAP_ABSENCE_TYPE } from '../sapStatement/absenceFix'
import { sapLabelName } from '../sapStatement/dayLabels'
import { stampingIntervals } from '../sapStatement/dayFix'
import { dayFrameCut, frameCutReason } from '../sapStatement/frameCut'
import type { DayOutcome, RuleDifference } from './types'

/**
 * What an empty TimeLedger day gets from one final SAP day:
 * - stampings -> clock times as "Take times from SAP" writes them; where
 *   TimeLedger's rules credit them differently from SAP (more than 0,01 h),
 *   SAP's value as "Take SAP value" stores it (`workedOverrideHc`, source
 *   'sapStatement', SAP's core-time violation when that is the reason);
 * - a whole-day label -> the absence "Take absence from SAP" would store
 *   (vacation, sick, flextime off, short-time work; training or an unknown
 *   label only when SAP credits exactly the day's target - an "other paid
 *   absence" keeps SAP's label in full words for the day's note);
 * - a public holiday or a free day -> nothing (holidays go to the list).
 */

function near(a: Hc | null, b: Hc | null): boolean {
  return a !== null && b !== null && Math.abs(a - b) <= REASON_TOLERANCE_HC
}

/** Which absence a day without stampings is, null when it is not one TimeLedger can store. */
function wholeDayType(sap: StatementDay): AbsenceType | null {
  const { wholeDay, creditedHc, targetHc } = sap
  if (!wholeDay || wholeDay === 'holiday') return null
  if (wholeDay !== 'other') return SAP_ABSENCE_TYPE[wholeDay] ?? null
  const paid = (targetHc ?? 0) > 0 && near(creditedHc, targetHc)
  if (!paid) return null
  return sap.labelKinds?.includes('training') ? 'training' : 'otherPaid'
}

function stampedDay(
  sap: StatementDay,
  ctx: DayContext,
  coreViolationHc: Hc
): { outcome: DayOutcome; rule: RuleDifference | null } {
  const entry: DayEntry = { date: sap.date, intervals: stampingIntervals(sap), allocations: [] }
  const labels = sap.labelKinds ?? []
  const outcome = (e: DayEntry): DayOutcome => ({ kind: 'times', date: sap.date, entry: e, labels })
  if (sap.creditedHc === null) return { outcome: outcome(entry), rule: null }
  const input: CreditReasonInput = {
    date: sap.date,
    entry,
    ctx,
    sapHc: sap.creditedHc,
    coreViolationHc
  }
  const rulesDay = creditedWith(input)
  const rulesHc = creditedOf(rulesDay)
  if (Math.abs(input.sapHc - rulesHc) <= REASON_TOLERANCE_HC)
    return { outcome: outcome(entry), rule: null }
  const found = findCreditReason(input)
  const reason =
    found.kind !== 'unknown'
      ? found
      : (frameCutReason(dayFrameCut(sap, rulesDay), input.sapHc - rulesHc) ?? found)
  const workedHc = input.sapHc - rulesDay.absenceCreditHc
  const taken = workedHc >= 0
  const rule: RuleDifference = { date: sap.date, sapHc: input.sapHc, rulesHc, reason, taken }
  if (!taken) return { outcome: outcome(entry), rule }
  return {
    outcome: outcome({
      ...entry,
      workedOverrideHc: workedHc,
      workedOverrideSource: 'sapStatement',
      ...(reason.kind === 'coreTime' ? { workedOverrideCoreTimeHc: reason.hc } : {})
    }),
    rule
  }
}

/** The outcome of a final SAP day on a date TimeLedger has nothing for. */
export function fillDay(
  sap: StatementDay,
  ctx: DayContext,
  coreViolationHc: Hc
): { outcome: DayOutcome; rule: RuleDifference | null } {
  if (sap.stampings.length > 0) return stampedDay(sap, ctx, coreViolationHc)
  const date = sap.date
  const type = wholeDayType(sap)
  if (type) {
    const entry: DayEntry = { date, intervals: [], allocations: [], absence: { type } }
    const label = type === 'otherPaid' && sap.dayLabel ? sapLabelName(sap.dayLabel) : ''
    return {
      outcome: { kind: 'absence', date, entry, type, ...(label ? { sapLabel: label } : {}) },
      rule: null
    }
  }
  if (sap.wholeDay === 'holiday') return { outcome: { kind: 'free', date }, rule: null }
  if (sap.wholeDay === 'other')
    return {
      outcome: {
        kind: 'skipped',
        date,
        reason: 'unknownLabel',
        ...(sap.dayLabel ? { label: sap.dayLabel } : {})
      },
      rule: null
    }
  // No label: a free day, unless SAP shows figures it cannot be explained by.
  const empty = (sap.creditedHc ?? 0) === 0 && (sap.flexHc ?? 0) === 0
  return {
    outcome: empty ? { kind: 'free', date } : { kind: 'skipped', date, reason: 'noLabel' },
    rule: null
  }
}
