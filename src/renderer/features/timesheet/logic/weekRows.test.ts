import { describe, expect, it } from 'vitest'
import { dayEntry, testProject } from '@shared/demo'
import type { DayEntry, Project } from '@shared/types'
import { hoursByProject, pickerRecentIds, stableOrder, weekRowIds } from './weekRows'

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
    // Week-level hours count too.
    expect(weekRowIds(entries, [], all, [{ projectId: 'p', hc: 300 }])).toEqual([
      'z',
      'p',
      'a',
      'b'
    ])
  })
})

describe('stableOrder', () => {
  it('keeps existing rows in place and appends new ones', () => {
    expect(stableOrder(['a', 'b', 'c'], ['c', 'a', 'd', 'e'])).toEqual(['a', 'c', 'd', 'e'])
    expect(stableOrder(['a', 'b', 'c'], ['c'])).toEqual(['c'])
  })
  it('puts a row that replaces another one at its place (change project, undo)', () => {
    expect(stableOrder(['a', 'b', 'c'], ['c', 'a', 'd'])).toEqual(['a', 'd', 'c'])
    expect(stableOrder(['a', 'd', 'c'], ['b', 'c', 'a'])).toEqual(['a', 'b', 'c'])
  })
  it('puts a new row right below the one it was changed from when that one stays', () => {
    const place = { id: 'd', after: 'b' }
    expect(stableOrder(['a', 'b', 'c'], ['a', 'b', 'c', 'd'], place)).toEqual(['a', 'b', 'd', 'c'])
    // Merged into a row that is there already: the old row just goes.
    expect(stableOrder(['a', 'b', 'c'], ['a', 'c'], { id: 'c', after: 'b' })).toEqual(['a', 'c'])
  })
  it('puts a removed row back at its place when Undo brings it back', () => {
    expect(stableOrder(['a', 'c'], ['a', 'c', 'b'], { id: 'b', after: 'a' })).toEqual([
      'a',
      'b',
      'c'
    ])
    expect(stableOrder(['b', 'c'], ['b', 'c', 'a'], { id: 'a', before: 'b' })).toEqual([
      'a',
      'b',
      'c'
    ])
    // Without a place it comes back at the end.
    expect(stableOrder(['b', 'c'], ['b', 'c', 'a'])).toEqual(['b', 'c', 'a'])
  })
  it('returns the same array when nothing changed', () => {
    const prev = ['a', 'b']
    expect(stableOrder(prev, ['b', 'a'])).toBe(prev)
  })
})

describe('pickerRecentIds', () => {
  it('keeps the order, leaves out rows of the week and stops at five', () => {
    expect(pickerRecentIds(['a', 'z', 'b'], ['z'])).toEqual(['a', 'b'])
    expect(pickerRecentIds(['1', '2', '3', '4', '5', '6', '7'], ['2'])).toEqual([
      '1',
      '3',
      '4',
      '5',
      '6'
    ])
  })
})
