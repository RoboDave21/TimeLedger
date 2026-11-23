import {
  normalizeEnding,
  projectsWithoutSubPositions,
  subPositionsFromTemplates
} from '@shared/projects'
import type { AppData, SubPosition } from '@shared/types'
import { UserError } from '../errors'
import { commit } from '../history'
import { getData } from '../store'

/**
 * Sub-positions (docs/features/projects.md "Sub-positions"): giving projects
 * the defaults and the checks shared with the project actions. The kinds in
 * Settings are changed in subPositionKindActions.ts.
 */

/**
 * A typed list made ready to store: names trimmed, endings normalized
 * ("3.00.07" -> ".3.00.07"). Throws a UserError for an empty name or ending,
 * or an ending used twice.
 */
export function cleanSubPositions<T extends SubPosition>(list: readonly T[]): T[] {
  const seen = new Set<string>()
  return list.map((s) => {
    const name = s.name.trim()
    const ending = normalizeEnding(s.ending)
    if (name === '') throw new UserError('errors.subPositionNameMissing')
    if (ending === '') throw new UserError('errors.subPositionEndingMissing', { name })
    const key = ending.toUpperCase()
    if (seen.has(key)) throw new UserError('errors.subPositionEndingTwice', { ending })
    seen.add(key)
    return { ...s, name, ending }
  })
}

/** True when any day or week hours or a SAP booking refer to the sub-position. */
export function isSubPositionReferenced(data: AppData, projectId: string, subId: string): boolean {
  const hit = (x: { projectId: string; subPositionId?: string }): boolean =>
    x.projectId === projectId && x.subPositionId === subId
  for (const days of Object.values(data.days)) {
    for (const entry of Object.values(days)) if (entry.allocations.some(hit)) return true
  }
  for (const list of Object.values(data.weekAllocations)) if (list.some(hit)) return true
  return data.bookings.records.some((r) => r.items.some(hit) || r.lines.some(hit))
}

/**
 * Gives every project of the kind that has no sub-positions yet a copy of the
 * kind's defaults (one undo step). Returns how many.
 */
export function giveDefaultSubPositions(kindId: string): number {
  const data = getData()
  const settings = data.settings.subPositions
  const kind = settings.kinds.find((k) => k.id === kindId)
  if (!kind || kind.defaults.length === 0) return 0
  const ids = new Set(
    projectsWithoutSubPositions(data.projects.projects, settings, kindId).map((p) => p.id)
  )
  if (ids.size === 0) return 0
  commit('giveSubPositions', (d) => ({
    ...d,
    projects: {
      ...d.projects,
      projects: d.projects.projects.map((p) =>
        ids.has(p.id) ? { ...p, subPositions: subPositionsFromTemplates(kind.defaults) } : p
      )
    }
  }))
  return ids.size
}
