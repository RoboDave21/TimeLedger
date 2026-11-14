import { CATEGORY_IDS, defaultCategories } from '../defaults'
import type { AppData, Category, LegacyCategoryKey, LegacyImportProject, Project } from '../types'

/**
 * Matches the projects of the old workbook against the projects in the app
 * (trimmed, case-insensitive; rules at `findExisting`). Matches are reused,
 * the rest are created. A built-in category that was deleted is created again
 * for them.
 */

export interface LegacyProjectPlan {
  /** Workbook project key -> project id in the app (existing or new). */
  idByKey: Record<string, string>
  newProjects: Project[]
  /** Keys of workbook projects that matched a project already in the app. */
  matchedKeys: string[]
  /** Built-in categories that no longer exist and are created again. */
  recreatedCategories: Category[]
}

export interface IdSource {
  /** New project id. */
  newId: () => string
  /** Timestamp for `createdAt` of new projects. */
  createdAt: string
}

function norm(text: string): string {
  return text.replace(/\s+/g, ' ').trim().toLowerCase()
}

function categoryFor(
  key: LegacyCategoryKey,
  categories: Category[],
  recreated: Category[]
): string {
  const id = CATEGORY_IDS[key]
  if (categories.some((c) => c.id === id) || recreated.some((c) => c.id === id)) return id
  const builtIn = defaultCategories().find((c) => c.id === id)
  if (!builtIn) return id
  const maxSort = Math.max(
    -1,
    ...categories.map((c) => c.sortIndex),
    ...recreated.map((c) => c.sortIndex)
  )
  recreated.push({ ...builtIn, sortIndex: maxSort + 1 })
  return id
}

/** Same name and same code in the category: certainly the same project. */
function findExact(
  pool: Project[],
  categoryId: string,
  item: LegacyImportProject
): Project | undefined {
  const name = norm(item.name)
  const code = norm(item.code)
  return pool.find(
    (p) => p.categoryId === categoryId && norm(p.name) === name && norm(p.code) === code
  )
}

/** The one element of a list, or undefined when there are none or several. */
function only<T>(list: T[]): T | undefined {
  return list.length === 1 ? list[0] : undefined
}

/**
 * The project in the app that a workbook project stands for. Besides the exact
 * match, a renamed project (same code) or one with a changed code (same name)
 * is found, but only when that code or name is unambiguous on both sides:
 * several cost center items share the cost center as code and are different
 * projects. Last, a project that was moved to another category in the app.
 */
function findExisting(
  pool: Project[],
  categoryId: string,
  item: LegacyImportProject,
  items: LegacyImportProject[]
): Project | undefined {
  const exact = findExact(pool, categoryId, item)
  if (exact) return exact
  const inCategory = pool.filter((p) => p.categoryId === categoryId)
  const siblings = items.filter((i) => i.categoryKey === item.categoryKey)
  const name = norm(item.name)
  const code = norm(item.code)
  if (code !== '' && only(siblings.filter((i) => norm(i.code) === code))) {
    const byCode = only(inCategory.filter((p) => norm(p.code) === code))
    if (byCode) return byCode
  }
  if (only(siblings.filter((i) => norm(i.name) === name))) {
    const byName = only(inCategory.filter((p) => norm(p.name) === name))
    if (byName) return byName
  }
  return pool.find((p) => norm(p.name) === name && norm(p.code) === code)
}

export function planLegacyProjects(
  data: AppData,
  items: LegacyImportProject[],
  ids: IdSource
): LegacyProjectPlan {
  const existing = data.projects.projects
  const plan: LegacyProjectPlan = {
    idByKey: {},
    newProjects: [],
    matchedKeys: [],
    recreatedCategories: []
  }
  for (const item of items) {
    const categoryId = categoryFor(
      item.categoryKey,
      data.projects.categories,
      plan.recreatedCategories
    )
    const old = findExisting(existing, categoryId, item, items)
    if (old) {
      plan.idByKey[item.key] = old.id
      plan.matchedKeys.push(item.key)
      continue
    }
    // The same project (name and code) twice in the workbook: create it once.
    const created = findExact(plan.newProjects, categoryId, item)
    if (created) {
      plan.idByKey[item.key] = created.id
      continue
    }
    const project: Project = {
      id: ids.newId(),
      name: item.name,
      code: item.code,
      categoryId,
      status: item.archived ? 'archived' : 'active',
      pinned: false,
      createdAt: ids.createdAt
    }
    plan.newProjects.push(project)
    plan.idByKey[item.key] = project.id
  }
  return plan
}
