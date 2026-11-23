import { addDays, inRange } from '../calendar/dates'
import { targetKey } from '../projects/targets'
import type { Allocation, AppData, DateRange, Hc, IsoDate } from '../types'

/**
 * How often and how recently projects were used (for pickers and project
 * lists). Week-level allocations count as used on their segment start date.
 * Per project, sub-positions add up into their project; the target variants
 * keep them apart (key: `targetKey`, see @shared/projects).
 */

type KeyOf = (a: Allocation) => string
const byProject: KeyOf = (a) => a.projectId

export interface ProjectUsage {
  totalHc: Hc
  firstDate: IsoDate
  lastDate: IsoDate
  /** dates with an allocation > 0 for the project (a segment start counts once) */
  dayCount: number
}

/** Every (date, allocations) pair: day entries and week-level allocations. */
function* allAllocations(data: AppData): Generator<[IsoDate, readonly Allocation[]]> {
  for (const days of Object.values(data.days)) {
    for (const entry of Object.values(days)) yield [entry.date, entry.allocations]
  }
  for (const [date, list] of Object.entries(data.weekAllocations)) yield [date, list]
}

/**
 * Usage of every project over all stored days (allocations with hc > 0), or
 * only over the dates inside `range` (week-level hours count when their
 * segment start lies inside it).
 */
export function projectUsage(data: AppData, range?: DateRange): Map<string, ProjectUsage> {
  return usageBy(data, byProject, range)
}

/** Usage per target key: a project's own hours and each sub-position's apart. */
export function targetUsage(data: AppData, range?: DateRange): Map<string, ProjectUsage> {
  return usageBy(data, targetKey, range)
}

function usageBy(data: AppData, keyOf: KeyOf, range?: DateRange): Map<string, ProjectUsage> {
  const out = new Map<string, ProjectUsage>()
  const seen = new Set<string>()
  for (const [date, allocations] of allAllocations(data)) {
    if (range && !inRange(date, range)) continue
    for (const a of allocations) {
      if (a.hc <= 0) continue
      const id = keyOf(a)
      const u = out.get(id)
      const key = `${date}|${id}`
      if (!u) {
        out.set(id, { totalHc: a.hc, firstDate: date, lastDate: date, dayCount: 1 })
      } else {
        u.totalHc += a.hc
        if (date < u.firstDate) u.firstDate = date
        if (date > u.lastDate) u.lastDate = date
        if (!seen.has(key)) u.dayCount++
      }
      seen.add(key)
    }
  }
  return out
}

/**
 * Active projects allocated in [before - lookbackDays, before), most recently
 * used first; ties broken by hours in that window (desc), then id.
 */
export function recentProjectIds(data: AppData, before: IsoDate, lookbackDays: number): string[] {
  return recentBy(data, before, lookbackDays, byProject)
}

/** The same per target key (a sub-position counts apart from its siblings). */
export function recentTargetKeys(data: AppData, before: IsoDate, lookbackDays: number): string[] {
  return recentBy(data, before, lookbackDays, targetKey)
}

function recentBy(data: AppData, before: IsoDate, lookbackDays: number, keyOf: KeyOf): string[] {
  const from = addDays(before, -lookbackDays)
  const active = new Set(
    data.projects.projects.filter((p) => p.status === 'active').map((p) => p.id)
  )
  const last = new Map<string, IsoDate>()
  const total = new Map<string, Hc>()
  const use = (date: IsoDate, allocations: readonly Allocation[]): void => {
    if (date < from || date >= before) return
    for (const a of allocations) {
      if (a.hc <= 0 || !active.has(a.projectId)) continue
      const key = keyOf(a)
      total.set(key, (total.get(key) ?? 0) + a.hc)
      const prev = last.get(key)
      if (!prev || date > prev) last.set(key, date)
    }
  }
  for (const [yearKey, days] of Object.entries(data.days)) {
    if (yearKey < from.slice(0, 4) || yearKey > before.slice(0, 4)) continue
    for (const entry of Object.values(days)) use(entry.date, entry.allocations)
  }
  for (const [date, list] of Object.entries(data.weekAllocations)) use(date, list)
  return [...last.keys()].sort((a, b) => {
    const la = last.get(a) ?? ''
    const lb = last.get(b) ?? ''
    if (la !== lb) return la < lb ? 1 : -1
    return (total.get(b) ?? 0) - (total.get(a) ?? 0) || a.localeCompare(b)
  })
}
