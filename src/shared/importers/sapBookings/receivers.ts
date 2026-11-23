import type { AppData, IsoDate, Project } from '../../types'
import { matchKey } from '../projectList/plan'
import type { SapReceiverSeen } from './match'

/**
 * Keys and lookups behind the matching of SAP receivers (match.ts): the
 * receiver key (with / without "M"), the line key that tells projects on one
 * cost center apart, the newest spelling per receiver, projects by key and
 * the last date each project has hours on.
 */

/** The key a receiver is matched by: upper case, no spaces, a leading "M" before AG / AF dropped. */
export function receiverKey(code: string): string {
  return matchKey(code)
}

/** Separates the receiver key from the project id in a line key. */
export const PROJECT_MARK = '@'

/**
 * The key a booking line is netted and matched by: its receiver key, and
 * when several projects share that receiver (cost-center items such as
 * meetings and training on one cost center) also the project - the one
 * whose name the booking text contains ("Doe: October 2026 - Training"),
 * the longest name winning; otherwise the first active one.
 */
export function lineKey(projects: readonly Project[], code: string, text: string): string {
  const key = receiverKey(code)
  const shared = projects.filter((p) => receiverKey(p.code) === key)
  if (shared.length < 2) return key
  const lower = text.toLowerCase()
  const named = shared
    .filter((p) => p.name.trim() !== '' && lower.includes(p.name.trim().toLowerCase()))
    .sort((a, b) => b.name.length - a.name.length)[0]
  const chosen = named ?? shared.find((p) => p.status === 'active') ?? shared[0]
  return `${key}${PROJECT_MARK}${chosen.id}`
}

/** Per receiver key: the spelling of the newest file (ties: the later one). */
export function newestSpelling(seen: readonly SapReceiverSeen[]): Map<string, SapReceiverSeen> {
  const out = new Map<string, SapReceiverSeen>()
  for (const s of seen) {
    const before = out.get(s.key)
    if (!before || s.periodEnd >= before.periodEnd) out.set(s.key, s)
  }
  return out
}

/** Projects by receiver key; an exact spelling wins over one with / without "M". */
export function projectsByKey(projects: readonly Project[]): Map<string, Project> {
  const out = new Map<string, Project>()
  for (const p of projects) {
    const key = receiverKey(p.code)
    if (key === '') continue
    const before = out.get(key)
    if (
      !before ||
      (before.code.trim().toUpperCase() !== key && p.code.trim().toUpperCase() === key)
    )
      out.set(key, p)
  }
  return out
}

/** The last date each project has hours on (day or week level). */
export function lastHoursByProject(data: AppData): Map<string, IsoDate> {
  const out = new Map<string, IsoDate>()
  const note = (projectId: string, date: IsoDate) => {
    if ((out.get(projectId) ?? '') < date) out.set(projectId, date)
  }
  for (const year of Object.values(data.days))
    for (const entry of Object.values(year))
      for (const a of entry.allocations) if (a.hc > 0) note(a.projectId, entry.date)
  for (const [date, list] of Object.entries(data.weekAllocations))
    for (const a of list) if (a.hc > 0) note(a.projectId, date)
  return out
}
