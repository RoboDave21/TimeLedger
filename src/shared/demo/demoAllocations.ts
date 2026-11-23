import { addDays } from '../calendar/dates'
import { splitTargetKey, targetKey } from '../projects/targets'
import type { Allocation, Hc, IsoDate } from '../types'
import {
  ARCHIVED_POOL,
  DEMO_PROJECT_IDS,
  MAIN_PROJECT_POOL,
  SIDE_PROJECT_POOL
} from './demoProjects'
import type { Rng } from './rng'

/**
 * Fictitious project allocations for a demo day. Pieces are 0.5 h steps; the
 * main project takes the rest so the day is fully covered. The pools hold
 * target keys (a project, or a project's sub-position).
 */

const STEP = 50

function floorStep(hc: Hc): Hc {
  return Math.floor(hc / STEP) * STEP
}

/** Allocations covering `workedHc` (fully, or about half when `partial`). */
export function demoAllocations(
  date: IsoDate,
  today: IsoDate,
  workedHc: Hc,
  rng: Rng,
  partial: boolean
): Allocation[] {
  let rest = partial ? floorStep(workedHc * 0.5) : workedHc
  if (rest <= 0) return []
  const out: Allocation[] = []
  const add = (key: string, hc: Hc): void => {
    if (hc <= 0) return
    const existing = out.find((a) => targetKey(a) === key)
    if (existing) existing.hc += hc
    else out.push({ ...splitTargetKey(key), hc })
    rest -= hc
  }

  if (rng.chance(0.6)) add(DEMO_PROJECT_IDS.meetings, Math.min(rest, rng.pick([50, 50, 100, 150])))
  const old = date < addDays(today, -70)
  const main = old && rng.chance(0.25) ? rng.pick(ARCHIVED_POOL) : rng.pick(MAIN_PROJECT_POOL)
  if (rest > 200 && rng.chance(0.5)) {
    let side = rng.pick(SIDE_PROJECT_POOL)
    if (side === main) side = DEMO_PROJECT_IDS.admin
    add(side, floorStep(rest * (0.2 + rng.next() * 0.3)))
  }
  add(main, partial ? floorStep(rest) : rest)
  return out
}
