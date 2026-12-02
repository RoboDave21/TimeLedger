import { spreadHc } from '../importers/sapBookings/spread'
import type { Hc, IsoDate } from '../types'

/**
 * The "Whole month" card of the Timesheet (owner's decisions 1b, 2a, 3a,
 * 2026-12-02): typing a target's month total spreads the difference into the
 * "Whole week" hours of the month's week segments. The card stores nothing of
 * its own - hours live only on days and in a segment's Whole week.
 *
 *  - Raising: the extra hours go to the weeks in proportion to each week's
 *    free rest (worked minus everything on projects), so no week becomes "too
 *    much" while the total fits into the month's rest. Beyond the rest every
 *    week is filled and the excess is spread by worked hours (target hours,
 *    then the number of days, when nothing was worked yet).
 *  - Lowering: takes hours back only out of Whole week, in proportion to what
 *    each week has there. Day hours are never touched; when Whole week does
 *    not hold enough, the plan says so (`tooLow`).
 *  - Weeks with hours booked in SAP get nothing and lose nothing (3a). When
 *    the only weeks with room are booked, the plan asks first (`needsBooked`)
 *    and the caller repeats it with `includeBooked` after a yes.
 * Largest-remainder rounding (`spreadHc`): the parts always add up exactly.
 */

export interface SpreadWeek {
  /** Segment start: the key of its Whole week hours. */
  start: IsoDate
  /** Free rest of the segment: worked minus everything on projects (never below 0). */
  restHc: Hc
  workedHc: Hc
  /** Target hours of the segment (weights for the excess when nothing was worked yet). */
  targetHc: Hc
  /** Number of days of the segment (last fallback for the excess). */
  dayCount: number
  /** The segment has hours booked in SAP (any booking state but "none"). */
  booked: boolean
  /** The target's Whole week hours in this segment now. */
  weekHc: Hc
}

export interface WeekChange {
  start: IsoDate
  fromHc: Hc
  toHc: Hc
}

/** What the excess beyond the rest was spread by (null: it all fitted into the rest). */
export type ExcessBasis = 'worked' | 'target' | 'days' | null

export type MonthSpreadPlan =
  | { kind: 'same' }
  | {
      kind: 'raise'
      changes: WeekChange[]
      /** Booked weeks left out (3a). */
      skipped: IsoDate[]
      /** Hours beyond the free rest of the weeks used (they show "too much" afterwards). */
      beyondRestHc: Hc
      /** The month's rest afterwards (all weeks). */
      restAfterHc: Hc
      basis: ExcessBasis
    }
  | { kind: 'lower'; changes: WeekChange[]; skipped: IsoDate[] }
  /** Only booked weeks could take it: ask first, then plan again with `includeBooked`. */
  | { kind: 'needsBooked'; direction: 'raise' | 'lower' }
  /** Whole week does not hold enough: `weekHc` is in Whole week, `dayHc` on days. */
  | { kind: 'tooLow'; weekHc: Hc; dayHc: Hc }

export interface MonthSpreadOptions {
  /** After the user's yes: booked weeks take part too. */
  includeBooked?: boolean
}

const sum = (list: readonly number[]): number => list.reduce((s, v) => s + v, 0)

/** The weights for hours beyond the rest: worked hours, else target hours, else days. */
function excessWeights(weeks: readonly SpreadWeek[]): { weights: number[]; basis: ExcessBasis } {
  const worked = weeks.map((w) => w.workedHc)
  if (sum(worked) > 0) return { weights: worked, basis: 'worked' }
  const target = weeks.map((w) => w.targetHc)
  if (sum(target) > 0) return { weights: target, basis: 'target' }
  return { weights: weeks.map((w) => w.dayCount), basis: 'days' }
}

function changesOf(weeks: readonly SpreadWeek[], delta: readonly Hc[], sign: 1 | -1): WeekChange[] {
  return weeks
    .map((w, i) => ({ start: w.start, fromHc: w.weekHc, toHc: w.weekHc + sign * delta[i] }))
    .filter((c) => c.toHc !== c.fromHc)
}

function planRaise(
  weeks: readonly SpreadWeek[],
  addHc: Hc,
  includeBooked: boolean
): MonthSpreadPlan {
  const pool = includeBooked ? [...weeks] : weeks.filter((w) => !w.booked)
  const skipped = includeBooked ? [] : weeks.filter((w) => w.booked).map((w) => w.start)
  const rests = pool.map((w) => w.restHc)
  const restSum = sum(rests)
  // Nothing free outside the booked weeks: every week is booked, or the open
  // ones have neither rest nor work while booked weeks have work. Ask first.
  const openIdle = restSum === 0 && sum(pool.map((w) => w.workedHc)) === 0
  const bookedWork = weeks.some((w) => w.booked && w.workedHc > 0)
  if (!includeBooked && (pool.length === 0 || (openIdle && bookedWork)))
    return { kind: 'needsBooked', direction: 'raise' }
  let add: Hc[]
  let basis: ExcessBasis = null
  if (addHc <= restSum) add = spreadHc(addHc, rests)
  else {
    const excess = excessWeights(pool)
    basis = excess.basis
    add = spreadHc(addHc - restSum, excess.weights).map((hc, i) => hc + rests[i])
  }
  const usedRest = sum(add.map((hc, i) => Math.min(hc, rests[i])))
  return {
    kind: 'raise',
    changes: changesOf(pool, add, 1),
    skipped,
    beyondRestHc: Math.max(0, addHc - restSum),
    restAfterHc: sum(weeks.map((w) => w.restHc)) - usedRest,
    basis
  }
}

function planLower(
  weeks: readonly SpreadWeek[],
  takeHc: Hc,
  currentHc: Hc,
  includeBooked: boolean
): MonthSpreadPlan {
  const allWeekHc = sum(weeks.map((w) => w.weekHc))
  if (takeHc > allWeekHc) return { kind: 'tooLow', weekHc: allWeekHc, dayHc: currentHc - allWeekHc }
  const open = weeks.filter((w) => !w.booked)
  const openHc = sum(open.map((w) => w.weekHc))
  const bookedWith = weeks.filter((w) => w.booked && w.weekHc > 0).map((w) => w.start)
  if (takeHc <= openHc) {
    const take = spreadHc(
      takeHc,
      open.map((w) => w.weekHc)
    )
    return { kind: 'lower', changes: changesOf(open, take, -1), skipped: bookedWith }
  }
  if (!includeBooked) return { kind: 'needsBooked', direction: 'lower' }
  // After a yes: everything of the open weeks first, the remainder from the booked ones.
  const booked = weeks.filter((w) => w.booked)
  const fromBooked = spreadHc(
    takeHc - openHc,
    booked.map((w) => w.weekHc)
  )
  const changes = [
    ...changesOf(
      open,
      open.map((w) => w.weekHc),
      -1
    ),
    ...changesOf(booked, fromBooked, -1)
  ]
  const order = new Map(weeks.map((w, i) => [w.start, i]))
  changes.sort((a, b) => order.get(a.start)! - order.get(b.start)!)
  return { kind: 'lower', changes, skipped: [] }
}

/**
 * How typing `nextHc` as a target's month total (it has `currentHc` now: day
 * hours plus Whole week hours of the month) changes the Whole week hours of
 * `weeks` - the month's week segments in order.
 */
export function planMonthSpread(
  weeks: readonly SpreadWeek[],
  currentHc: Hc,
  nextHc: Hc,
  opts: MonthSpreadOptions = {}
): MonthSpreadPlan {
  for (const v of [currentHc, nextHc]) {
    if (!Number.isSafeInteger(v) || v < 0) throw new Error(`Bad hours: ${v}`)
  }
  const includeBooked = opts.includeBooked === true
  if (nextHc === currentHc || weeks.length === 0) return { kind: 'same' }
  if (nextHc > currentHc) return planRaise(weeks, nextHc - currentHc, includeBooked)
  return planLower(weeks, currentHc - nextHc, currentHc, includeBooked)
}
