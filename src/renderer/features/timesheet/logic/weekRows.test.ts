import { describe, expect, it } from 'vitest'
import { dayEntry, testProject } from '@shared/demo'
import type { DayEntry, Project } from '@shared/types'
import {
  hoursByProject,
  MAX_CHIPS,
  recentIdsFromEntries,
  stableOrder,
  suggestionChips,
  weekRowIds
} from './weekRows'

function projects(list: Project[]): Map<string, Project> {
  return new Map(list.map((p) => [p.id, p]))
}
const alpha = testProject('a', { name: 'Alpha' })
const beta = testProject('b', { name: 'beta' })
const zulu = testProject('z', { name: 'Zulu' })
const pinned = testProject('p', { name: 'Pinned', pinned: true })
const archived = testProject('x', { name: 'Old', status: 'archived', pinned: true })
const all = projects([alpha, beta, zulu, pinned, archived])

function alloc(date: string, ...rows: [string, number][]): DayEntry {
  return dayEntry(date, [], { allocations: rows.map(([projectId, hc]) => ({ projectId, hc })) })
}

describe('weekRowIds', () => {
  it('orders projects by hours, then added projects without hours', () => {
    const entries = [alloc('2026-11-09', ['a', 100], ['z', 400]), alloc('2026-11-10', ['b', 100])]
    expect(hoursByProject(entries).get('z')).toBe(400)
    expect(weekRowIds(entries, ['p', 'a', 'unknown'], all)).toEqual(['z', 'a', 'b', 'p'])
  })
})

describe('stableOrder', () => {
  it('keeps existing rows in place and appends new ones', () => {
    expect(stableOrder(['a', 'b', 'c'], ['c', 'a', 'd'])).toEqual(['a', 'c', 'd'])
  })
  it('returns the same array when nothing changed', () => {
    const prev = ['a', 'b']
    expect(stableOrder(prev, ['b', 'a'])).toBe(prev)
  })
})

describe('suggestionChips', () => {
  it('offers pinned, then recent, active and not shown, at most MAX_CHIPS', () => {
    expect(
      suggestionChips({ projectsById: all, shownIds: ['a'], recentIds: ['a', 'z', 'x', 'b'] })
    ).toEqual(['p', 'z', 'b'])
    const many = projects(
      Array.from({ length: 10 }, (_, i) => testProject(`m${i}`, { name: `M${i}`, pinned: true }))
    )
    expect(suggestionChips({ projectsById: many, shownIds: [], recentIds: [] })).toHaveLength(
      MAX_CHIPS
    )
  })
})

describe('recentIdsFromEntries', () => {
  it('orders by last use, then hours', () => {
    const entries = [
      alloc('2026-11-02', ['a', 100], ['b', 900]),
      alloc('2026-11-03', ['z', 100]),
      alloc('2026-11-04', ['a', 100], ['x', 100])
    ]
    expect(recentIdsFromEntries(entries, (id) => id !== 'x')).toEqual(['a', 'z', 'b'])
  })
})
