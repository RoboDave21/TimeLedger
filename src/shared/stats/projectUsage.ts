import { addDays } from '../calendar/dates'
import type { AppData, Hc, IsoDate } from '../types'

/** How often and how recently projects were used (for pickers and project lists). */

export interface ProjectUsage {
  totalHc: Hc
  firstDate: IsoDate
  lastDate: IsoDate
  /** days with an allocation > 0 for the project */
  dayCount: number
}

/** Usage of every project over all stored days (allocations with hc > 0). */
export function projectUsage(data: AppData): Map<string, ProjectUsage> {
  const out = new Map<string, ProjectUsage>()
  for (const days of Object.values(data.days)) {
    for (const entry of Object.values(days)) {
      const seen = new Set<string>()
      for (const a of entry.allocations) {
        if (a.hc <= 0) continue
        const u = out.get(a.projectId)
        if (!u) {
          out.set(a.projectId, { totalHc: a.hc, firstDate: entry.date, lastDate: entry.date, dayCount: 1 })
        } else {
          u.totalHc += a.hc
          if (entry.date < u.firstDate) u.firstDate = entry.date
          if (entry.date > u.lastDate) u.lastDate = entry.date
          if (!seen.has(a.projectId)) u.dayCount++
        }
        seen.add(a.projectId)
      }
    }
  }
  return out
}

/**
 * Active projects allocated in [before - lookbackDays, before), most recently
 * used first; ties broken by hours in that window (desc), then id.
 */
export function recentProjectIds(data: AppData, before: IsoDate, lookbackDays: number): string[] {
  const from = addDays(before, -lookbackDays)
  const active = new Set(data.projects.projects.filter((p) => p.status === 'active').map((p) => p.id))
  const last = new Map<string, IsoDate>()
  const total = new Map<string, Hc>()
  for (const [yearKey, days] of Object.entries(data.days)) {
    if (yearKey < from.slice(0, 4) || yearKey > before.slice(0, 4)) continue
    for (const entry of Object.values(days)) {
      if (entry.date < from || entry.date >= before) continue
      for (const a of entry.allocations) {
        if (a.hc <= 0 || !active.has(a.projectId)) continue
        total.set(a.projectId, (total.get(a.projectId) ?? 0) + a.hc)
        const prev = last.get(a.projectId)
        if (!prev || entry.date > prev) last.set(a.projectId, entry.date)
      }
    }
  }
  return [...last.keys()].sort((a, b) => {
    const la = last.get(a) ?? ''
    const lb = last.get(b) ?? ''
    if (la !== lb) return la < lb ? 1 : -1
    return (total.get(b) ?? 0) - (total.get(a) ?? 0) || a.localeCompare(b)
  })
}
