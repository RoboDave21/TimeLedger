import type { Project, SubPosition, SubPositionSettings, SubPositionTemplate } from '../types'
import { newId } from '../util/id'
import { kindForReceiver } from './subPositionKinds'
import { hasSubPositions } from './targets'

/**
 * The lists of Settings > Sub-positions (one per number beginning, internally
 * a "kind") applied to the user's existing projects:
 * - a new list entry for the projects of that list that lack its ending;
 * - sub-positions that carry only their number as name (the SAP bookings
 *   import creates them so while the list is empty) and their repair from
 *   the list entry with the same ending.
 * Archived projects count like active ones (they are just not in use now).
 * Never renames a sub-position the user gave a real name.
 * See docs/features/projects.md ("Sub-positions").
 */

const squash = (text: string): string => text.replace(/\s+/g, '').toUpperCase()

/** Same ending, case and spaces ignored. */
export function sameEnding(a: string, b: string): boolean {
  return squash(a) === squash(b)
}

/**
 * True for a sub-position that has no real name yet: empty, or only its
 * number - the ending (with or without the dot) or the full receiver (also
 * with / without a leading "M").
 */
export function isUnnamedSubPosition(project: Pick<Project, 'code'>, sub: SubPosition): boolean {
  const name = squash(sub.name)
  if (name === '') return true
  const ending = squash(sub.ending)
  const receiver = squash(project.code) + ending
  const withoutM = receiver.startsWith('M') ? receiver.slice(1) : receiver
  return (
    name === ending ||
    name === ending.replace(/^\./, '') ||
    name === receiver ||
    name === withoutM ||
    name === `M${withoutM}`
  )
}

/** The project's sub-positions without a real name, in their order. */
export function unnamedSubPositions(project: Project): SubPosition[] {
  return (project.subPositions ?? []).filter((s) => isUnnamedSubPosition(project, s))
}

/** True when the project has at least one sub-position without a real name. */
export function hasUnnamedSubPositions(project: Project): boolean {
  return (project.subPositions ?? []).some((s) => isUnnamedSubPosition(project, s))
}

/** The projects (active and archived) whose receiver belongs to the list. */
export function projectsOfList(
  projects: readonly Project[],
  settings: SubPositionSettings,
  kindId: string
): Project[] {
  return projects.filter((p) => kindForReceiver(p.code, settings)?.id === kindId)
}

/**
 * The projects of the list that would get a new list entry: those that
 * already have sub-positions but none with this ending. Projects without any
 * sub-positions are left out - they are booked on themselves until the user
 * gives them the whole list ("N projects have no sub-positions yet").
 */
export function projectsLackingEnding(
  projects: readonly Project[],
  settings: SubPositionSettings,
  kindId: string,
  ending: string
): Project[] {
  return projectsOfList(projects, settings, kindId).filter(
    (p) => hasSubPositions(p) && !p.subPositions!.some((s) => sameEnding(s.ending, ending))
  )
}

/** The projects with the entry added at the end of their sub-positions (others unchanged). */
export function withEntryAdded(
  projects: readonly Project[],
  ids: ReadonlySet<string>,
  entry: Pick<SubPositionTemplate, 'name' | 'ending'>
): Project[] {
  return projects.map((p) => {
    if (!ids.has(p.id) || p.subPositions?.some((s) => sameEnding(s.ending, entry.ending))) return p
    const sub: SubPosition = { id: newId('sub'), name: entry.name, ending: entry.ending }
    return { ...p, subPositions: [...(p.subPositions ?? []), sub] }
  })
}

/** One list entry whose name some projects of the list lack for the same ending. */
export interface NameRepair {
  entry: SubPositionTemplate
  /** Ids of the projects with an unnamed sub-position of that ending. */
  projectIds: string[]
}

/**
 * Per entry of the list that has a real name: the projects of the list with
 * a sub-position of the same ending that is still without a name.
 */
export function nameRepairs(
  projects: readonly Project[],
  settings: SubPositionSettings,
  kindId: string
): NameRepair[] {
  const kind = settings.kinds.find((k) => k.id === kindId)
  if (!kind) return []
  const ofList = projectsOfList(projects, settings, kindId)
  return kind.defaults.flatMap((entry) => {
    if (isUnnamedSubPosition({ code: '' }, entry)) return []
    const projectIds = ofList
      .filter((p) =>
        (p.subPositions ?? []).some(
          (s) => sameEnding(s.ending, entry.ending) && isUnnamedSubPosition(p, s)
        )
      )
      .map((p) => p.id)
    return projectIds.length > 0 ? [{ entry, projectIds }] : []
  })
}

/**
 * The projects with the unnamed sub-positions of the entry's ending named
 * like the entry (only in the given projects; real names stay).
 */
export function withNamesRepaired(
  projects: readonly Project[],
  ids: ReadonlySet<string>,
  entry: Pick<SubPositionTemplate, 'name' | 'ending'>
): Project[] {
  return projects.map((p) => {
    if (!ids.has(p.id) || !p.subPositions) return p
    let changed = false
    const subPositions = p.subPositions.map((s) => {
      if (!sameEnding(s.ending, entry.ending) || !isUnnamedSubPosition(p, s)) return s
      changed = true
      return { ...s, name: entry.name }
    })
    return changed ? { ...p, subPositions } : p
  })
}

/**
 * The name of a sub-position with this ending that a receiver gets: the
 * entry with that ending in the receiver's list, else in any list, else the
 * ending itself (to be named later).
 */
export function listNameForEnding(
  settings: SubPositionSettings,
  receiver: string,
  ending: string
): string {
  const own = kindForReceiver(receiver, settings)?.defaults ?? []
  const named = (t: SubPositionTemplate): boolean =>
    sameEnding(t.ending, ending) && !isUnnamedSubPosition({ code: '' }, t)
  return (
    own.find(named)?.name ?? settings.kinds.flatMap((k) => k.defaults).find(named)?.name ?? ending
  )
}
