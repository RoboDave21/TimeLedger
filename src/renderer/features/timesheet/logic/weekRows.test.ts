import { describe, expect, it } from 'vitest'
import { dayEntry, testProject } from '@shared/demo'
import type { DayEntry, Project } from '@shared/types'
import {
  allocatedIds,
  MAX_SUGGESTIONS,
  recentIdsFromEntries,
  shouldSuggest,
  weekRows,
  type WeekRowsInput
} from './weekRows'

const cats = new Map([
  ['cat-1', 0],
  ['cat-2', 1]
])
function projects(list: Project[]): Map<string, Project> {
  return new Map(list.map((p) => [p.id, p]))
}
const alpha = testProject('a', { name: 'Alpha', categoryId: 'cat-2' })
const beta = testProject('b', { name: 'beta', categoryId: 'cat-2' })
const zulu = testProject('z', { name: 'Zulu', categoryId: 'cat-1' })
const pinned = testProject('p', { name: 'Pinned', categoryId: 'cat-2', pinned: true })
const archived = testProject('x', { name: 'Old', status: 'archived', pinned: true })

function alloc(date: string, ...rows: [string, number][]): DayEntry {
  return dayEntry(date, [], { allocations: rows.map(([projectId, hc]) => ({ projectId, hc })) })
}

function input(over: Partial<WeekRowsInput>): WeekRowsInput {
  return {
    entries: [],
    projectsById: projects([alpha, beta, zulu, pinned, archived]),
    categoryOrder: cats,
    showSuggestions: false,
    ...over
  }
}

describe('weekRows', () => {
  it('lists allocated projects by category order, then name', () => {
    const entries = [
      alloc('2026-11-09', ['b', 100], ['a', 200]),
      undefined,
      alloc('2026-11-11', ['z', 50])
    ]
    expect(weekRows(input({ entries }))).toEqual([
      { projectId: 'z', kind: 'allocated' },
      { projectId: 'a', kind: 'allocated' },
      { projectId: 'b', kind: 'allocated' }
    ])
  })

  it('ignores zero allocations and sorts added rows in place', () => {
    const entries = [alloc('2026-11-09', ['b', 100], ['z', 0])]
    expect(weekRows(input({ entries, addedIds: ['a', 'b', 'unknown'] }))).toEqual([
      { projectId: 'a', kind: 'added' },
      { projectId: 'b', kind: 'allocated' }
    ])
  })

  it('appends pinned then recent suggestions, skipping shown, dismissed and archived ones', () => {
    const entries = [alloc('2026-11-09', ['a', 100])]
    const rows = weekRows(
      input({ entries, showSuggestions: true, recentIds: ['a', 'z', 'b'], dismissedIds: ['z'] })
    )
    expect(rows).toEqual([
      { projectId: 'a', kind: 'allocated' },
      { projectId: 'p', kind: 'suggested' },
      { projectId: 'b', kind: 'suggested' }
    ])
  })

  it('shows no suggestions when the week does not ask for them', () => {
    expect(weekRows(input({ recentIds: ['a'] }))).toEqual([])
  })

  it('offers at most MAX_SUGGESTIONS suggestions', () => {
    const many = Array.from({ length: 12 }, (_, i) => testProject(`m${i}`, { name: `M${i}` }))
    const rows = weekRows(
      input({
        projectsById: projects(many),
        showSuggestions: true,
        recentIds: many.map((p) => p.id)
      })
    )
    expect(rows).toHaveLength(MAX_SUGGESTIONS)
    expect(rows[0].projectId).toBe('m0')
  })

  it('collects allocated ids', () => {
    expect([...allocatedIds([alloc('2026-11-09', ['a', 1], ['b', 0])])]).toEqual(['a'])
  })
})

describe('shouldSuggest', () => {
  it('suggests for current and future weeks and for weeks with open hours', () => {
    expect(shouldSuggest('2026-11-09', '2026-11-09', 0)).toBe(true)
    expect(shouldSuggest('2026-11-16', '2026-11-09', 0)).toBe(true)
    expect(shouldSuggest('2026-11-02', '2026-11-09', 0)).toBe(false)
    expect(shouldSuggest('2026-11-02', '2026-11-09', 25)).toBe(true)
  })
})

describe('recentIdsFromEntries', () => {
  it('orders by last use, then hours', () => {
    const entries = [
      alloc('2026-10-20', ['a', 800]),
      alloc('2026-10-27', ['b', 100], ['z', 300]),
      undefined,
      alloc('2026-10-21', ['x', 500])
    ]
    expect(recentIdsFromEntries(entries, (id) => id !== 'x')).toEqual(['z', 'b', 'a'])
  })
})
