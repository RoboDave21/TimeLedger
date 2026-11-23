import {
  normalizeEnding,
  projectsWithoutSubPositions,
  subPositionsFromTemplates
} from '@shared/projects'
import type { AppData, SubPosition, SubPositionSettings, SubPositionTemplate } from '@shared/types'
import { newId } from '@shared/util'
import { UserError } from '../errors'
import { commit } from '../history'
import { getData } from '../store'
import { updateSettings } from './settingsActions'

/**
 * Sub-positions (docs/features/projects.md "Sub-positions"): the default list
 * in Settings, giving projects the defaults, and the checks shared with the
 * project actions. Every change is one undo step.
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

/** Gives every matching project without sub-positions a copy of the defaults. Returns how many. */
export function giveDefaultSubPositions(): number {
  const data = getData()
  const settings = data.settings.subPositions
  const ids = new Set(
    projectsWithoutSubPositions(data.projects.projects, settings).map((p) => p.id)
  )
  if (ids.size === 0 || settings.defaults.length === 0) return 0
  commit('giveSubPositions', (d) => ({
    ...d,
    projects: {
      ...d.projects,
      projects: d.projects.projects.map((p) =>
        ids.has(p.id) ? { ...p, subPositions: subPositionsFromTemplates(settings.defaults) } : p
      )
    }
  }))
  return ids.size
}

function updateSubSettings(fn: (s: SubPositionSettings) => SubPositionSettings): boolean {
  return updateSettings((s) => ({ ...s, subPositions: fn(s.subPositions) }), 'changeSubPositions')
}

/** Which receivers get the defaults ("AF"). */
export function setSubPositionPrefix(prefix: string): boolean {
  return updateSubSettings((s) => ({ ...s, prefix: prefix.trim() }))
}

/** Adds a default sub-position at the end; returns its id. */
export function addDefaultSubPosition(name: string, ending: string): string {
  const id = newId('sub')
  const current = getData().settings.subPositions.defaults
  const defaults = cleanSubPositions([...current, { id, name, ending }])
  updateSubSettings((s) => ({ ...s, defaults }))
  return id
}

/** Renames a default sub-position or changes its ending. */
export function updateDefaultSubPosition(
  id: string,
  patch: Partial<Pick<SubPositionTemplate, 'name' | 'ending'>>
): boolean {
  const current = getData().settings.subPositions.defaults
  const defaults = cleanSubPositions(current.map((t) => (t.id === id ? { ...t, ...patch } : t)))
  return updateSubSettings((s) => ({ ...s, defaults }))
}

export function removeDefaultSubPosition(id: string): boolean {
  return updateSubSettings((s) => ({ ...s, defaults: s.defaults.filter((t) => t.id !== id) }))
}

/** Moves a default sub-position one place up (-1) or down (+1). */
export function moveDefaultSubPosition(id: string, step: -1 | 1): boolean {
  return updateSubSettings((s) => {
    const list = [...s.defaults]
    const i = list.findIndex((t) => t.id === id)
    const j = i + step
    if (i < 0 || j < 0 || j >= list.length) return s
    ;[list[i], list[j]] = [list[j], list[i]]
    return { ...s, defaults: list }
  })
}
