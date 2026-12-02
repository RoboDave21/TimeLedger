import type { AppData, Hc, ReceiverSpelling } from '../types'
import { monthKeyOf } from './spellings'

/**
 * The hours of a project per spelling of its receiver (shown in the project
 * list's tooltip and the project dialog: "AG100123 · Jan 2024 – Mar 2025 ·
 * 412.5 h"). Week-level hours count in the month of their week part (a
 * part never spans two months).
 */

/** Per project: hours per month ("YYYY-MM"), day and week level, sub-positions included. */
export function projectMonthHours(data: AppData): Map<string, Map<string, Hc>> {
  const out = new Map<string, Map<string, Hc>>()
  const add = (projectId: string, date: string, hc: Hc) => {
    if (hc <= 0) return
    const months = out.get(projectId) ?? new Map<string, Hc>()
    const month = monthKeyOf(date)
    months.set(month, (months.get(month) ?? 0) + hc)
    out.set(projectId, months)
  }
  for (const year of Object.values(data.days))
    for (const entry of Object.values(year))
      for (const a of entry.allocations) add(a.projectId, entry.date, a.hc)
  for (const [date, list] of Object.entries(data.weekAllocations))
    for (const a of list) add(a.projectId, date, a.hc)
  return out
}

export interface SpellingUsage {
  spelling: ReceiverSpelling
  /** Hours in the months it applies. */
  hc: Hc
  /** First and last month with hours ("YYYY-MM"); undefined without hours. */
  firstMonth?: string
  lastMonth?: string
}

/** Hours, first and last month of each spelling (list from `spellingsOf`). */
export function spellingUsage(
  list: readonly ReceiverSpelling[],
  months: ReadonlyMap<string, Hc> | undefined
): SpellingUsage[] {
  return list.map((spelling, i) => {
    const from = spelling.from ?? ''
    const until = list[i + 1]?.from
    const usage: SpellingUsage = { spelling, hc: 0 }
    for (const [month, hc] of [...(months ?? [])].sort(([a], [b]) => (a < b ? -1 : 1))) {
      if (month < from || (until !== undefined && month >= until)) continue
      usage.hc += hc
      usage.firstMonth ??= month
      usage.lastMonth = month
    }
    return usage
  })
}
