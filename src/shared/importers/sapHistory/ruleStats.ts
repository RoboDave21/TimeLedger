import { weekdayIndex } from '../../calendar/dates'
import type { DayContext } from '../../rules/context'
import type { Hc, IsoDate, StatementDay } from '../../types'
import { isCoreTimeViolation } from '../sapStatement/sections'
import { compareDayRules, type DayRuleResult } from './dayRules'
import type { DaysHc, DiffReason, EdgeCount, KeptPeriod, RuleStats } from './types'

/**
 * The rule comparison summed up per year and per month: how many stamped
 * days agree, why the others differ (days and hours, SAP more / SAP less),
 * how SAP treated days stamped beyond the frame edges, and days stamped
 * through the break window with a short break.
 */

const TOLERANCE_HC = 1
const REASONS: DiffReason[] = ['breakDeduction', 'beforeFrame', 'afterFrame', 'coreTime', 'other']

const daysHc = (): DaysHc => ({ days: 0, hc: 0 })
const edge = (): EdgeCount => ({
  days: 0,
  sapCutNothing: 0,
  sapCutSame: 0,
  sapCutMore: 0,
  other: 0
})

export function emptyStats(key: string): RuleStats {
  const reasons = {} as RuleStats['reasons']
  for (const r of REASONS) reasons[r] = { sapMore: daysHc(), sapLess: daysHc() }
  return {
    key,
    stampedDays: 0,
    skipped: 0,
    agree: 0,
    reasons,
    otherWithLabel: 0,
    afterFrame: edge(),
    beforeFrame: edge(),
    lunch: { days: 0, same: 0, sapDeductedMore: daysHc(), sapDeductedLess: daysHc() }
  }
}

const add = (x: DaysHc, hc: Hc): void => {
  x.days++
  x.hc += Math.abs(hc)
}

function countEdge(e: EdgeCount, r: DayRuleResult, withoutCutHc: Hc, reason: DiffReason): void {
  e.days++
  const gap = r.sapHc - r.appHc
  if (Math.abs(gap) <= TOLERANCE_HC) e.sapCutSame++
  else if (Math.abs(r.sapHc - withoutCutHc) <= TOLERANCE_HC) e.sapCutNothing++
  else if (gap < 0 && reason !== 'breakDeduction' && reason !== 'coreTime') e.sapCutMore++
  else e.other++
}

/** Stamped through the break window (start before, end after) with less than the minimum break. */
function shortLunch(sap: StatementDay, r: DayRuleResult, ctx: DayContext): boolean {
  const rules = ctx.settings.timeRules
  const minBreak = rules.minBreakByWeekday[weekdayIndex(sap.date)] ?? 0
  // Only days without a frame cut, so the break is the only rule at work.
  if (minBreak === 0 || r.day.breakTakenMin >= minBreak || r.day.frameCutMin > 0) return false
  const closed = sap.stampings.filter((x) => x.end !== null)
  if (closed.length === 0) return false
  const first = Math.min(...closed.map((x) => x.start))
  const last = Math.max(...closed.map((x) => x.end!))
  return first < rules.breakWindowStart && last > rules.breakWindowEnd
}

function addDay(s: RuleStats, r: DayRuleResult, ctx: DayContext, sap: StatementDay): void {
  s.stampedDays++
  const gap = r.sapHc - r.appHc
  if (r.reason === null) s.agree++
  else {
    const c = s.reasons[r.reason]
    add(gap > 0 ? c.sapMore : c.sapLess, gap)
    if (r.reason === 'other' && (sap.labelKinds?.length ?? 0) > 0) s.otherWithLabel++
  }
  const pieces = r.day.frameCutPieces
  const { frameStart, frameEnd } = ctx.settings.timeRules
  const reason = r.reason ?? 'other'
  if (frameEnd !== null && pieces.some((p) => p.start >= frameEnd))
    countEdge(s.afterFrame, r, r.noEndHc, reason)
  if (frameStart !== null && pieces.some((p) => p.end <= frameStart))
    countEdge(s.beforeFrame, r, r.noStartHc, reason)
  if (shortLunch(sap, r, ctx)) {
    s.lunch.days++
    if (Math.abs(gap) <= TOLERANCE_HC) s.lunch.same++
    else add(gap < 0 ? s.lunch.sapDeductedMore : s.lunch.sapDeductedLess, gap)
  }
}

export interface RuleTables {
  byYear: RuleStats[]
  byMonth: RuleStats[]
}

export function ruleStats(kept: readonly KeptPeriod[], ctx: DayContext): RuleTables {
  const years = new Map<string, RuleStats>()
  const months = new Map<string, RuleStats>()
  const statsOf = (map: Map<string, RuleStats>, key: string): RuleStats => {
    const found = map.get(key) ?? emptyStats(key)
    map.set(key, found)
    return found
  }
  for (const { period, warnedDates } of kept) {
    const kzv = new Map<IsoDate, Hc>()
    for (const w of period.wageTypes.filter(isCoreTimeViolation))
      kzv.set(w.date, (kzv.get(w.date) ?? 0) + w.hc)
    for (const sap of period.days) {
      if (sap.provisional || sap.stampings.length === 0 || sap.creditedHc === null) continue
      const year = statsOf(years, sap.date.slice(0, 4))
      const month = statsOf(months, sap.date.slice(0, 7))
      if (warnedDates.has(sap.date)) {
        for (const s of [year, month]) {
          s.stampedDays++
          s.skipped++
        }
        continue
      }
      const r = compareDayRules(sap, ctx, kzv.get(sap.date) ?? 0)
      for (const s of [year, month]) addDay(s, r, ctx, sap)
    }
  }
  const sorted = (map: Map<string, RuleStats>): RuleStats[] =>
    [...map.values()].sort((a, b) => (a.key < b.key ? -1 : 1))
  return { byYear: sorted(years), byMonth: sorted(months) }
}
