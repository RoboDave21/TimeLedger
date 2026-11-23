import type { Project, SubPosition, SubPositionSettings, SubPositionTemplate } from '../types'
import { newId } from '../util/id'

/**
 * Projects and their sub-positions as places hours go to ("targets"). A
 * target is a project, or one sub-position of a project. Hours, booked items
 * and booking lines refer to it with `projectId` + optional `subPositionId`;
 * maps and rows use one string for it, the target key:
 *   "prj-abc"            the project itself
 *   "prj-abc/sub-xyz"    a sub-position of it
 * Sub-positions add up into their project wherever a project is shown.
 * See docs/features/projects.md ("Sub-positions").
 */

export interface TargetRef {
  projectId: string
  subPositionId?: string
}

/** Never part of an id (ids are "<prefix>-<base36>"). */
const SEPARATOR = '/'

export function targetKey(ref: TargetRef): string {
  return ref.subPositionId ? `${ref.projectId}${SEPARATOR}${ref.subPositionId}` : ref.projectId
}

/** The parts of a target key; `subPositionId` only when there is one. */
export function splitTargetKey(key: string): TargetRef {
  const at = key.indexOf(SEPARATOR)
  if (at < 0) return { projectId: key }
  return { projectId: key.slice(0, at), subPositionId: key.slice(at + 1) }
}

export function projectIdOfKey(key: string): string {
  const at = key.indexOf(SEPARATOR)
  return at < 0 ? key : key.slice(0, at)
}

/** `{ subPositionId }` when set, else `{}` - for spreading into stored objects. */
export function subPositionPart(ref: TargetRef): { subPositionId?: string } {
  return ref.subPositionId ? { subPositionId: ref.subPositionId } : {}
}

export function hasSubPositions(project: Project | undefined): boolean {
  return (project?.subPositions?.length ?? 0) > 0
}

export function findSubPosition(
  project: Project | undefined,
  id: string | undefined
): SubPosition | undefined {
  if (!id) return undefined
  return project?.subPositions?.find((s) => s.id === id)
}

/** The SAP receiver of a target: the project's receiver + the sub-position's ending. */
export function fullReceiver(project: Project, sub?: SubPosition): string {
  const code = project.code.trim()
  return sub ? `${code}${sub.ending}` : code
}

/** A target resolved against the project list. */
export interface ResolvedTarget {
  project: Project
  /** Set for a sub-position target (undefined when the id is unknown, see `known`). */
  subPosition?: SubPosition
  /** False when the key names a sub-position the project no longer has. */
  known: boolean
}

export function resolveTarget(
  projectsById: ReadonlyMap<string, Project>,
  key: string
): ResolvedTarget | undefined {
  const { projectId, subPositionId } = splitTargetKey(key)
  const project = projectsById.get(projectId)
  if (!project) return undefined
  if (!subPositionId) return { project, known: true }
  const subPosition = findSubPosition(project, subPositionId)
  return { project, subPosition, known: subPosition !== undefined }
}

/** "Project" or "Project · Sub-position"; undefined for an unknown project. */
export function targetName(
  projectsById: ReadonlyMap<string, Project>,
  ref: TargetRef
): string | undefined {
  const project = projectsById.get(ref.projectId)
  if (!project) return undefined
  const sub = findSubPosition(project, ref.subPositionId)
  return sub ? `${project.name} · ${sub.name}` : project.name
}

/**
 * The stored form of a typed ending: spaces removed, a leading dot added
 * ("3.00.07" -> ".3.00.07"). Empty stays empty.
 */
export function normalizeEnding(text: string): string {
  const value = text.replace(/\s+/g, '')
  if (value === '') return ''
  return value.startsWith('.') ? value : `.${value}`
}

/**
 * True when the receiver starts with the prefix ("AF"), also with an "M"
 * before it ("MAF..." - old projects got an M at a changeover). Case is
 * ignored; an empty prefix matches nothing.
 */
export function matchesSubPositionPrefix(code: string, prefix: string): boolean {
  const p = prefix.trim().toUpperCase()
  if (p === '') return false
  const c = code.trim().toUpperCase()
  return c.startsWith(p) || (c.startsWith('M') && c.slice(1).startsWith(p))
}

/** Fresh sub-positions (own ids) from the default list. */
export function subPositionsFromTemplates(
  templates: readonly SubPositionTemplate[]
): SubPosition[] {
  return templates.map((t) => ({ id: newId('sub'), name: t.name, ending: t.ending }))
}

/**
 * A project without sub-positions whose receiver matches the prefix gets a
 * copy of the default sub-positions; any other project comes back unchanged.
 */
export function withDefaultSubPositions(project: Project, settings: SubPositionSettings): Project {
  if (hasSubPositions(project) || settings.defaults.length === 0) return project
  if (!matchesSubPositionPrefix(project.code, settings.prefix)) return project
  return { ...project, subPositions: subPositionsFromTemplates(settings.defaults) }
}

/** Projects that match the prefix but have no sub-positions yet (Settings offers the defaults). */
export function projectsWithoutSubPositions(
  projects: readonly Project[],
  settings: SubPositionSettings
): Project[] {
  return projects.filter(
    (p) => !hasSubPositions(p) && matchesSubPositionPrefix(p.code, settings.prefix)
  )
}
