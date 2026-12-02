import { describe, expect, it } from 'vitest'
import { testProject } from '@shared/demo'
import { CATEGORY_IDS, defaultCategories } from '@shared/defaults'
import {
  activeCategoryKeys,
  categoryFilterEntries,
  matchesCategories,
  NO_CATEGORY_KEY,
  toggleCategoryKey
} from './categoryFilter'
import { buildProjectGroups, DEFAULT_SORT } from './projectList'

const C = CATEGORY_IDS
const categories = defaultCategories()
const known = new Set(categories.map((c) => c.id))
const offerA = testProject('a', { name: 'Alpha', categoryId: C.offer })
const offerOld = testProject('o', { name: 'Old offer', categoryId: C.offer, status: 'archived' })
const exec = testProject('e', { name: 'Hall', categoryId: C.execution })
const dev = testProject('d', { name: 'Robot', categoryId: C.development })
const orphan = testProject('x', { name: 'Lost', categoryId: 'cat-gone' })
const projects = [offerA, offerOld, exec, dev, orphan]

const keys = (...k: string[]): ReadonlySet<string> => new Set(k)

describe('category filter', () => {
  it('lets every project through when nothing is chosen', () => {
    expect(projects.every((p) => matchesCategories(p, keys(), known))).toBe(true)
  })

  it('keeps only the chosen categories, several at once', () => {
    const chosen = keys(C.offer, C.development)
    expect(projects.filter((p) => matchesCategories(p, chosen, known)).map((p) => p.id)).toEqual([
      'a',
      'o',
      'd'
    ])
  })

  it('treats a project of a deleted category as "Without category"', () => {
    expect(matchesCategories(orphan, keys(NO_CATEGORY_KEY), known)).toBe(true)
    expect(matchesCategories(offerA, keys(NO_CATEGORY_KEY), known)).toBe(false)
  })

  it('drops a chosen category that no longer exists', () => {
    expect([...activeCategoryKeys(keys(C.offer, 'cat-gone'), categories)]).toEqual([C.offer])
    expect(activeCategoryKeys(keys('cat-gone'), categories).size).toBe(0)
    expect([...activeCategoryKeys(keys(NO_CATEGORY_KEY), categories)]).toEqual([NO_CATEGORY_KEY])
  })

  it('ticks and unticks a key', () => {
    const one = toggleCategoryKey(keys(), C.offer)
    expect([...one]).toEqual([C.offer])
    expect(toggleCategoryKey(one, C.offer).size).toBe(0)
  })
})

describe('categoryFilterEntries', () => {
  const base = { projects, categories, filter: 'active' as const, query: '', chosen: keys() }

  it('lists every category in category order with the projects the other filters let through', () => {
    const entries = categoryFilterEntries(base)
    expect(entries.map((e) => e.key)).toEqual([...categories.map((c) => c.id), NO_CATEGORY_KEY])
    const count = (key: string): number | undefined => entries.find((e) => e.key === key)?.count
    expect(count(C.offer)).toBe(1) // the archived offer is not "Active"
    expect(count(C.costCenter)).toBe(0)
    expect(count(NO_CATEGORY_KEY)).toBe(1)
  })

  it('follows "Which projects" and the search', () => {
    const all = categoryFilterEntries({ ...base, filter: 'all' })
    expect(all.find((e) => e.key === C.offer)?.count).toBe(2)
    const searched = categoryFilterEntries({ ...base, filter: 'all', query: 'old' })
    expect(searched.find((e) => e.key === C.offer)?.count).toBe(1)
    expect(searched.find((e) => e.key === C.execution)?.count).toBe(0)
  })

  it('shows "Without category" only when it has projects or is chosen', () => {
    const without = categoryFilterEntries({ ...base, projects: [offerA] })
    expect(without.some((e) => e.key === NO_CATEGORY_KEY)).toBe(false)
    const chosen = categoryFilterEntries({ ...base, projects: [offerA], chosen: keys('') })
    expect(chosen.at(-1)).toEqual({ key: NO_CATEGORY_KEY, count: 0 })
  })
})

describe('buildProjectGroups with a category filter', () => {
  const input = {
    projects,
    categories,
    usage: new Map(),
    filter: 'all' as const,
    query: '',
    sort: DEFAULT_SORT
  }

  it('shows only the groups of the chosen categories', () => {
    const groups = buildProjectGroups({ ...input, categoryKeys: keys(C.offer, C.execution) })
    expect(groups.map((g) => g.categoryId)).toEqual([C.execution, C.offer])
  })

  it('combines with the search and "Which projects"', () => {
    const groups = buildProjectGroups({
      ...input,
      filter: 'active',
      query: 'old',
      categoryKeys: keys(C.offer)
    })
    expect(groups).toEqual([])
  })

  it('can show only "Without category"', () => {
    const groups = buildProjectGroups({ ...input, categoryKeys: keys(NO_CATEGORY_KEY) })
    expect(groups.map((g) => g.categoryId)).toEqual([null])
  })
})
