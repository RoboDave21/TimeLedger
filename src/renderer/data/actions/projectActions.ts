import type { AppData, Project, ProjectStatus } from '@shared/types'
import { newId } from '@shared/util'
import { commit } from '../history'
import { getData } from '../store'
import { assertNonEmpty, optionalText, sameJson } from './validate'

/** Actions for projects (the things hours are booked to). Categories: categoryActions.ts. */

export interface NewProjectInput {
  name: string
  /** SAP receiver (PSP element or cost center); may be empty for now. */
  code?: string
  categoryId: string
  status?: ProjectStatus
  pinned?: boolean
  notes?: string
}

export type ProjectPatch = Partial<Omit<Project, 'id' | 'createdAt'>>

function assertCategory(data: AppData, categoryId: string): void {
  if (!data.projects.categories.some((c) => c.id === categoryId))
    throw new Error(`Unknown category: ${categoryId}`)
}

function withProjects(data: AppData, projects: Project[]): AppData {
  return { ...data, projects: { ...data.projects, projects } }
}

/** Creates a project and returns its new id. */
export function addProject(input: NewProjectInput): string {
  const name = assertNonEmpty(input.name, 'Project name')
  assertCategory(getData(), input.categoryId)
  const project: Project = {
    id: newId('prj'),
    name,
    code: (input.code ?? '').trim(),
    categoryId: input.categoryId,
    status: input.status ?? 'active',
    pinned: input.pinned ?? false,
    createdAt: new Date().toISOString()
  }
  const notes = optionalText(input.notes)
  if (notes) project.notes = notes
  commit('Add project', (data) => withProjects(data, [...data.projects.projects, project]))
  return project.id
}

/** Changes fields of a project. Returns false when the project is unknown or nothing changed. */
export function updateProject(id: string, patch: ProjectPatch): boolean {
  if (patch.name !== undefined)
    patch = { ...patch, name: assertNonEmpty(patch.name, 'Project name') }
  if (patch.code !== undefined) patch = { ...patch, code: patch.code.trim() }
  if (patch.categoryId !== undefined) assertCategory(getData(), patch.categoryId)
  return commit('Edit project', (data) => {
    const list = data.projects.projects
    const index = list.findIndex((p) => p.id === id)
    if (index < 0) return data
    const updated: Project = { ...list[index], ...patch }
    if ('notes' in patch && !optionalText(patch.notes)) delete updated.notes
    if (sameJson(updated, list[index])) return data
    return withProjects(
      data,
      list.map((p, i) => (i === index ? updated : p))
    )
  })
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
  return commit('Delete project', (d) =>
    withProjects(
      d,
      d.projects.projects.filter((p) => p.id !== id)
    )
  )
}
