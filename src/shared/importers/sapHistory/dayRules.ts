import { computeDay, type DayComputed } from '../../rules/dayComputation'
import type { DayContext } from '../../rules/context'
import type { Hc, Settings, StatementDay, TimeRules } from '../../types'
import { stampingIntervals } from '../sapStatement/dayFix'
import type { DiffReason } from './types'

/**
 * One stamped SAP day against TimeLedger's rules: the day's stampings become
 * intervals as "Take times from SAP" does, TimeLedger credits them with the
 * given settings, and a differing day gets its most likely reason. The reason
 * is found by trying rule variants in a fixed order and taking the first that
 * makes TimeLedger credit exactly what SAP credited:
 *   core time (SAP's core-time violation of that day = the gap),
 *   after the frame end (no end cut), before the frame start (no start cut),
 *   break deduction (no break rule; the full missing break without the 6 h
 *   limit; every gap counted as break),
 *   after the frame end (a later or - on a day stamped beyond or near the
 *   end - earlier frame end), the same before the frame start, else "other".
 */

const TOLERANCE_HC = 1
/** How far a frame edge is moved outwards (SAP cut less) when looking for SAP's edge. */
const OUTWARD_MAX_MIN = 240
/** How far inwards (SAP cut more). */
const INWARD_MAX_MIN = 120
/** A day counts as stamped near an edge up to this many minutes inside it. */
const NEAR_EDGE_MIN = 30

export interface DayRuleResult {
  sapHc: Hc
  appHc: Hc
  day: DayComputed
  reason: DiffReason | null
  /** Credited with that rule edge left out (to see whether SAP cut nothing there). */
  noEndHc: Hc
  noStartHc: Hc
}

function credited(sap: StatementDay, ctx: DayContext, rules?: Partial<TimeRules>): DayComputed {
  const settings: Settings = rules
    ? { ...ctx.settings, timeRules: { ...ctx.settings.timeRules, ...rules } }
    : ctx.settings
  const entry = { date: sap.date, intervals: stampingIntervals(sap), allocations: [] }
  return computeDay(sap.date, entry, { ...ctx, settings })
}

const hcOf = (d: DayComputed): Hc => d.workedHc + d.absenceCreditHc

/** Was the day stamped beyond that edge of the frame, or up to NEAR_EDGE_MIN before it? */
function stampedNear(sap: StatementDay, edge: 'frameStart' | 'frameEnd', at: number): boolean {
  const closed = sap.stampings.filter((s) => s.end !== null)
  if (closed.length === 0) return false
  if (edge === 'frameEnd') return Math.max(...closed.map((s) => s.end!)) >= at - NEAR_EDGE_MIN
  return Math.min(...closed.map((s) => s.start)) <= at + NEAR_EDGE_MIN
}

/**
 * Is there a moved edge with which TimeLedger matches SAP? Moving it inwards
 * (SAP cut more) counts only on a day stamped beyond that edge or close to it,
 * and only up to INWARD_MAX_MIN - otherwise any day SAP credits less would
 * look like a frame cut.
 */
function edgeMatches(
  sap: StatementDay,
  ctx: DayContext,
  edge: 'frameStart' | 'frameEnd',
  target: Hc
): boolean {
  const base = ctx.settings.timeRules[edge]
  if (base === null) return false
  const inward = edge === 'frameEnd' ? -1 : 1
  const inwardMax = stampedNear(sap, edge, base) ? INWARD_MAX_MIN : 0
  for (let shift = 1; shift <= OUTWARD_MAX_MIN; shift++) {
    for (const at of [base + inward * shift, base - inward * shift]) {
      const isInward = at === base + inward * shift
      if (at < 0 || at > 1440 || (isInward && shift > inwardMax)) continue
      if (Math.abs(hcOf(credited(sap, ctx, { [edge]: at })) - target) <= TOLERANCE_HC) return true
    }
  }
  return false
}

function reasonOf(
  sap: StatementDay,
  day: DayComputed,
  sapHc: Hc,
  ctx: DayContext,
  kzvHc: Hc
): DiffReason {
  const appHc = hcOf(day)
  const gap = sapHc - appHc
  const matches = (rules: Partial<TimeRules>): boolean => {
    const hc = hcOf(credited(sap, ctx, rules))
    return hc !== appHc && Math.abs(hc - sapHc) <= TOLERANCE_HC
  }
  if (kzvHc > 0 && Math.abs(gap + kzvHc) <= TOLERANCE_HC) return 'coreTime'
  if (matches({ frameEnd: null })) return 'afterFrame'
  if (matches({ frameStart: null })) return 'beforeFrame'
  if (matches({ minBreakByWeekday: [0, 0, 0, 0, 0, 0, 0] })) return 'breakDeduction'
  if (matches({ breakAppliesAfter: 0 })) return 'breakDeduction'
  if (matches({ breakWindowStart: 0, breakWindowEnd: 1440 })) return 'breakDeduction'
  if (edgeMatches(sap, ctx, 'frameEnd', sapHc)) return 'afterFrame'
  if (edgeMatches(sap, ctx, 'frameStart', sapHc)) return 'beforeFrame'
  return 'other'
}

/** Compare one stamped, final SAP day; `kzvHc` = SAP's core-time violation of that day. */
export function compareDayRules(sap: StatementDay, ctx: DayContext, kzvHc: Hc): DayRuleResult {
  const day = credited(sap, ctx)
  const appHc = hcOf(day)
  const sapHc = sap.creditedHc ?? 0
  const reason =
    Math.abs(sapHc - appHc) <= TOLERANCE_HC ? null : reasonOf(sap, day, sapHc, ctx, kzvHc)
  return {
    sapHc,
    appHc,
    day,
    reason,
    noEndHc: hcOf(credited(sap, ctx, { frameEnd: null })),
    noStartHc: hcOf(credited(sap, ctx, { frameStart: null }))
  }
}
