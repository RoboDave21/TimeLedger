import type { AppData, Category } from '@shared/types'
import { newId } from '@shared/util'
import { commit } from '../history'
import { getData } from '../store'
import { assertNonEmpty, sameJson } from './validate'

/** Actions for project categories (groups with a color and an order). */

export interface NewCategoryInput {
  name: string
  /** CSS hex color, e.g. "#0891b2". */
  color: string
  appendProjectNameToText?: boolean
}

export type CategoryPatch = Partial<Omit<Category, 'id' | 'sortIndex'>>

function sorted(categories: Category[]): Category[] {
  return [...categories].sort((a, b) => a.sortIndex - b.sortIndex)
}

function withCategories(data: AppData, categories: Category[]): AppData {
  return { ...data, projects: { ...data.projects, categories } }
}

/** Creates a category at the end of the order and returns its id. */
export function addCategory(input: NewCategoryInput): string {
  const category: Category = {
    id: newId('cat'),
    name: assertNonEmpty(input.name, 'Category name'),
    color: assertNonEmpty(input.color, 'Category color'),
    appendProjectNameToText: input.appendProjectNameToText ?? false,
    sortIndex: getData().projects.categories.reduce((max, c) => Math.max(max, c.sortIndex + 1), 0)
  }
  commit('Add category', (data) => withCategories(data, [...data.projects.categories, category]))
  return category.id
}

export function updateCategory(id: string, patch: CategoryPatch): boolean {
  if (patch.name !== undefined)
    patch = { ...patch, name: assertNonEmpty(patch.name, 'Category name') }
  if (patch.color !== undefined)
    patch = { ...patch, color: assertNonEmpty(patch.color, 'Category color') }
  return commit('Edit category', (data) => {
    const list = data.projects.categories
    const index = list.findIndex((c) => c.id === id)
    if (index < 0) return data
    const updated = { ...list[index], ...patch }
    if (sameJson(updated, list[index])) return data
    return withCategories(
      data,
      list.map((c, i) => (i === index ? updated : c))
    )
  })
}

/** Deletes a category. Refuses (returns false) while projects use it. */
export function deleteCategory(id: string): boolean {
  const data = getData()
  if (!data.projects.categories.some((c) => c.id === id)) return false
  if (data.projects.projects.some((p) => p.categoryId === id)) return false
  return commit('Delete category', (d) =>
    withCategories(
      d,
      d.projects.categories.filter((c) => c.id !== id)
    )
  )
}

/** Moves a category one place up or down; sortIndex is renumbered 0..n-1. */
export function moveCategory(id: string, direction: 'up' | 'down'): boolean {
  return commit('Reorder categories', (data) => {
    const list = sorted(data.projects.categories)
    const index = list.findIndex((c) => c.id === id)
    const target = direction === 'up' ? index - 1 : index + 1
    if (index < 0 || target < 0 || target >= list.length) return data
    ;[list[index], list[target]] = [list[target], list[index]]
    return withCategories(
      data,
      list.map((c, i) => (c.sortIndex === i ? c : { ...c, sortIndex: i }))
    )
  })
}
