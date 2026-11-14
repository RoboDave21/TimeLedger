import { beforeEach, describe, expect, it } from 'vitest'
import { CATEGORY_IDS } from '@shared/defaults'
import { getData } from '../store'
import { setupStore } from '../testSetup'
import { setAllocation } from './allocationActions'
import { addCategory, deleteCategory, moveCategory, updateCategory } from './categoryActions'
import {
  addProject,
  deleteProject,
  setProjectStatus,
  togglePinned,
  updateProject
} from './projectActions'

const project = (id: string) => getData().projects.projects.find((p) => p.id === id)

describe('project actions', () => {
  beforeEach(() => {
    setupStore()
  })

  it('adds, updates, archives and pins projects', () => {
    const id = addProject({ name: '  Gamma ', code: ' XY1 ', categoryId: CATEGORY_IDS.offer })
    expect(project(id)).toMatchObject({
      name: 'Gamma',
      code: 'XY1',
      status: 'active',
      pinned: false
    })
    expect(updateProject(id, { name: 'Gamma 2' })).toBe(true)
    expect(updateProject(id, { name: 'Gamma 2' })).toBe(false)
    setProjectStatus(id, 'archived')
    togglePinned(id)
    expect(project(id)).toMatchObject({ name: 'Gamma 2', status: 'archived', pinned: true })
    expect(() => addProject({ name: ' ', categoryId: CATEGORY_IDS.offer })).toThrow()
    expect(() => addProject({ name: 'X', categoryId: 'nope' })).toThrow()
  })

  it('stores an own colour and removes it again (back to the category colour)', () => {
    const id = addProject({ name: 'Delta', categoryId: CATEGORY_IDS.offer, color: '#0891b2' })
    expect(project(id)?.color).toBe('#0891b2')
    expect(updateProject(id, { color: '#be185d' })).toBe(true)
    expect(project(id)?.color).toBe('#be185d')
    expect(updateProject(id, { color: null })).toBe(true)
    expect(project(id)).not.toHaveProperty('color')
    expect(updateProject(id, { color: null })).toBe(false)
    const plain = addProject({ name: 'Epsilon', categoryId: CATEGORY_IDS.offer, color: null })
    expect(project(plain)).not.toHaveProperty('color')
  })

  it('refuses to delete a project that has hours', () => {
    setAllocation('2026-11-10', 'prj-a', 100)
    expect(deleteProject('prj-a')).toBe(false)
    expect(deleteProject('prj-b')).toBe(true)
    expect(project('prj-b')).toBeUndefined()
  })
})

describe('category actions', () => {
  beforeEach(() => {
    setupStore()
  })

  it('adds at the end, updates and refuses to delete used categories', () => {
    const id = addCategory({ name: 'Training', color: '#123456' })
    const cats = getData().projects.categories
    expect(cats[cats.length - 1]).toMatchObject({
      id,
      sortIndex: 5,
      appendProjectNameToText: false
    })
    updateCategory(id, { appendProjectNameToText: true })
    expect(getData().projects.categories.find((c) => c.id === id)?.appendProjectNameToText).toBe(
      true
    )
    expect(deleteCategory(CATEGORY_IDS.execution)).toBe(false) // used by the test projects
    expect(deleteCategory(id)).toBe(true)
  })

  it('moves categories and renumbers sortIndex', () => {
    expect(moveCategory(CATEGORY_IDS.costCenter, 'up')).toBe(false)
    moveCategory(CATEGORY_IDS.development, 'up')
    const order = [...getData().projects.categories]
      .sort((a, b) => a.sortIndex - b.sortIndex)
      .map((c) => c.id)
    expect(order.slice(0, 2)).toEqual([CATEGORY_IDS.development, CATEGORY_IDS.costCenter])
  })
})
