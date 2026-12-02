import { lacksNameAndCode, withDefaultSubPositions, withStoredSpellings } from '@shared/projects'
import type { AppData, Project, ProjectStatus, SubPosition } from '@shared/types'
import { newId } from '@shared/util'
import { UserError } from '../errors'
import { commit } from '../history'
import { getData } from '../store'
import { cleanSubPositions, isSubPositionReferenced } from './subPositionActions'
import { optionalText, sameJson } from './validate'

/**
 * Actions for projects (the things hours are booked to). A project needs a
 * name or a receiver (code), not both (`@shared/projects` names.ts).
 * Categories: categoryActions.ts; the default sub-positions:
 * subPositionActions.ts.
 */

export interface NewProjectInput {
  /** May be empty when a code is given (a project with only its number). */
  name: string
  /** SAP receiver (PSP element or cost center); may be empty for now. */
  code?: string
  categoryId: string
  /** Own colour (hex); omit to follow the category's colour. */
  color?: string | null
  status?: ProjectStatus
  pinned?: boolean
  notes?: string
  /**
   * Sub-positions as typed in the project dialog. Omit to apply the defaults
   * from Settings (a project whose receiver matches the prefix gets a copy).
   */
  subPositions?: SubPosition[]
}

/** `color: null` removes the own colour (the project follows its category again). */
export type ProjectPatch = Partial<Omit<Project, 'id' | 'createdAt' | 'color'>> & {
  color?: string | null
}

/** The stored form of an own colour: trimmed hex, or undefined for "like category". */
function ownColor(color: string | null | undefined): string | undefined {
  const value = color?.trim()
  return value ? value : undefined
}

function assertNameOrCode(project: { name: string; code: string }): void {
  if (lacksNameAndCode(project)) throw new Error('A project needs a name or a receiver')
}

function assertCategory(data: AppData, categoryId: string): void {
  if (!data.projects.categories.some((c) => c.id === categoryId))
    throw new Error(`Unknown category: ${categoryId}`)
}

function withProjects(data: AppData, projects: Project[]): AppData {
  return { ...data, projects: { ...data.projects, projects } }
}

/** Creates a project and returns its new id. */
export function addProject(input: NewProjectInput): string {
  const name = input.name.trim()
  assertNameOrCode({ name, code: input.code ?? '' })
  const data = getData()
  assertCategory(data, input.categoryId)
  const subs = input.subPositions && cleanSubPositions(input.subPositions)
  let project: Project = {
    id: newId('prj'),
    name,
    code: (input.code ?? '').trim(),
    categoryId: input.categoryId,
    status: input.status ?? 'active',
    pinned: input.pinned ?? false,
    createdAt: new Date().toISOString()
  }
  const color = ownColor(input.color)
  if (color) project.color = color
  const notes = optionalText(input.notes)
  if (notes) project.notes = notes
  if (subs === undefined) project = withDefaultSubPositions(project, data.settings.subPositions)
  else if (subs.length > 0) project.subPositions = subs
  commit('addProject', (data) => withProjects(data, [...data.projects.projects, project]))
  return project.id
}

/**
 * Changes fields of a project. Returns false when the project is unknown or
 * nothing changed. `subPositions` replaces the list; a sub-position that hours
 * or bookings refer to cannot be removed (UserError). `spellings` (the
 * spellings of the receiver in SAP) replaces the list too; it is stored
 * cleaned, its last one always the code (`withStoredSpellings`).
 */
export function updateProject(id: string, patch: ProjectPatch): boolean {
  if (patch.name !== undefined) patch = { ...patch, name: patch.name.trim() }
  if (patch.code !== undefined) patch = { ...patch, code: patch.code.trim() }
  if (patch.categoryId !== undefined) assertCategory(getData(), patch.categoryId)
  if (patch.subPositions !== undefined) {
    patch = { ...patch, subPositions: cleanSubPositions(patch.subPositions) }
    assertKeepsUsedSubPositions(getData(), id, patch.subPositions ?? [])
  }
  return commit('editProject', (data) => {
    const list = data.projects.projects
    const index = list.findIndex((p) => p.id === id)
    if (index < 0) return data
    const { color, ...rest } = patch
    // Spellings of the receiver: stored cleanly, the last one always the code.
    const updated: Project = withStoredSpellings({ ...list[index], ...rest })
    assertNameOrCode(updated)
    if ('color' in patch) {
      const own = ownColor(color)
      if (own) updated.color = own
      else delete updated.color
    }
    if ('notes' in patch && !optionalText(patch.notes)) delete updated.notes
    if (updated.subPositions?.length === 0) delete updated.subPositions
    if (sameJson(updated, list[index])) return data
    return withProjects(
      data,
      list.map((p, i) => (i === index ? updated : p))
    )
  })
}

function assertKeepsUsedSubPositions(data: AppData, id: string, next: SubPosition[]): void {
  const project = data.projects.projects.find((p) => p.id === id)
  for (const sub of project?.subPositions ?? []) {
    if (next.some((s) => s.id === sub.id)) continue
    if (isSubPositionReferenced(data, id, sub.id)) {
      throw new UserError('errors.subPositionInUse', { name: sub.name })
    }
  }
}

export function setProjectStatus(id: string, status: ProjectStatus): boolean {
  return updateProject(id, { status })
}

export function togglePinned(id: string): boolean {
  const project = getData().projects.projects.find((p) => p.id === id)
  return project ? updateProject(id, { pinned: !project.pinned }) : false
}

/** True when any day, week-level row or SAP booking refers to the project (then it may only be archived). */
export function isProjectReferenced(data: AppData, id: string): boolean {
  for (const days of Object.values(data.days)) {
    for (const entry of Object.values(days)) {
      if (entry.allocations.some((a) => a.projectId === id)) return true
    }
  }
  for (const list of Object.values(data.weekAllocations)) {
    if (list.some((a) => a.projectId === id)) return true
  }
  return data.bookings.records.some(
    (r) => r.items.some((i) => i.projectId === id) || r.lines.some((l) => l.projectId === id)
  )
}

/** Deletes a project. Refuses (returns false) while hours or bookings refer to it. */
export function deleteProject(id: string): boolean {
  const data = getData()
  if (!data.projects.projects.some((p) => p.id === id) || isProjectReferenced(data, id))
    return false
  return commit('deleteProject', (d) =>
    withProjects(
      d,
      d.projects.projects.filter((p) => p.id !== id)
    )
  )
}
