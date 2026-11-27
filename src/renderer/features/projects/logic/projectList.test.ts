import { describe, expect, it } from 'vitest'
import { testProject } from '@shared/demo'
import { CATEGORY_IDS, defaultCategories } from '@shared/defaults'
import type { ProjectUsage } from '@shared/stats'
import {
  buildProjectGroups,
  countByStatus,
  DEFAULT_SORT,
  matchesSearch,
  nextSort,
  visibleRowIds,
  GROUP_ROW_LIMIT,
  shownRows,
  type ProjectListInput
} from './projectList'

const C = CATEGORY_IDS
const alpha = testProject('a', { name: 'Alpha migration', code: 'AB123.010', categoryId: C.offer })
const beta = testProject('b', { name: 'beta', code: '4711', categoryId: C.costCenter })
const zulu = testProject('z', { name: 'Zulu', code: '', categoryId: C.offer })
const old = testProject('o', { name: 'Old', categoryId: C.offer, status: 'archived' })
const orphan = testProject('x', { name: 'Lost', categoryId: 'cat-gone' })

function usage(entries: [string, number, string][]): Map<string, ProjectUsage> {
  return new Map(
    entries.map(([id, totalHc, lastDate]) => [
      id,
      { totalHc, firstDate: lastDate, lastDate, dayCount: 1 }
    ])
  )
}

const base: ProjectListInput = {
  projects: [zulu, alpha, beta, old, orphan],
  categories: defaultCategories(),
  usage: usage([
    ['a', 500, '2026-10-01'],
    ['z', 1200, '2026-09-01'],
    ['b', 100, '2026-11-01']
  ]),
  filter: 'active',
  query: '',
  sort: DEFAULT_SORT
}

const ids = (input: ProjectListInput): string[][] =>
  buildProjectGroups(input).map((g) => g.rows.map((r) => r.project.id))

describe('buildProjectGroups', () => {
  it('groups by category order, sorts by name, puts unknown categories last', () => {
    const groups = buildProjectGroups(base)
    expect(groups.map((g) => g.categoryId)).toEqual([C.costCenter, C.offer, null])
    expect(ids(base)).toEqual([['b'], ['a', 'z'], ['x']])
    expect(groups[1].rows[0]).toMatchObject({ totalHc: 500, lastUsed: '2026-10-01' })
    expect(groups[2].rows[0]).toMatchObject({ totalHc: 0, lastUsed: null })
  })

  it('filters by status', () => {
    expect(ids({ ...base, filter: 'archived' })).toEqual([['o']])
    expect(ids({ ...base, filter: 'all' })).toEqual([['b'], ['a', 'o', 'z'], ['x']])
  })

  it('sorts by hours or last used, never used last', () => {
    expect(ids({ ...base, sort: { key: 'hours', dir: 'desc' } })[1]).toEqual(['z', 'a'])
    expect(ids({ ...base, filter: 'all', sort: { key: 'lastUsed', dir: 'desc' } })[1]).toEqual([
      'a',
      'z',
      'o'
    ])
  })

  it('searches name and code with all words', () => {
    expect(ids({ ...base, query: 'alp 010' })).toEqual([['a']])
    expect(ids({ ...base, query: '4711' })).toEqual([['b']])
    expect(ids({ ...base, query: 'nothing' })).toEqual([])
  })
})

describe('helpers', () => {
  it('matchesSearch ignores case and order', () => {
    expect(matchesSearch(alpha, 'MIGRATION alpha')).toBe(true)
    expect(matchesSearch(alpha, '')).toBe(true)
  })

  it('nextSort starts columns in their natural direction and flips the active one', () => {
    expect(nextSort(DEFAULT_SORT, 'hours')).toEqual({ key: 'hours', dir: 'desc' })
    expect(nextSort({ key: 'hours', dir: 'desc' }, 'hours')).toEqual({ key: 'hours', dir: 'asc' })
    expect(nextSort({ key: 'hours', dir: 'desc' }, 'name')).toEqual(DEFAULT_SORT)
  })

  it('countByStatus', () => {
    expect(countByStatus(base.projects)).toEqual({ active: 4, archived: 1, all: 5 })
  })

  it('visibleRowIds skips collapsed groups', () => {
    const groups = buildProjectGroups(base)
    expect(visibleRowIds(groups, new Set([C.offer]))).toEqual(['b', 'x'])
    expect(visibleRowIds(groups, new Set(['']))).toEqual(['b', 'a', 'z'])
  })

  it('draws the first rows of a long group until "Show all"', () => {
    const many = Array.from({ length: GROUP_ROW_LIMIT + 5 }, (_, i) =>
      testProject(`p${String(i).padStart(3, '0')}`, { name: `P${i}`, categoryId: C.offer })
    )
    const [group] = buildProjectGroups({ ...base, projects: many, filter: 'all' })
    expect(shownRows(group!, new Set())).toHaveLength(GROUP_ROW_LIMIT)
    expect(shownRows(group!, new Set([C.offer]))).toHaveLength(GROUP_ROW_LIMIT + 5)
    expect(visibleRowIds([group!], new Set())).toHaveLength(GROUP_ROW_LIMIT)
    expect(visibleRowIds([group!], new Set(), new Set([C.offer]))).toHaveLength(GROUP_ROW_LIMIT + 5)
  })
})

describe('projects without a name', () => {
  const bare = testProject('n', { name: '', code: 'AG100940.001', categoryId: C.offer })
  const input = { ...base, projects: [...base.projects, bare] }

  it('sort and search by their receiver', () => {
    expect(ids(input)[1]).toEqual(['n', 'a', 'z'])
    expect(matchesSearch(bare, '100940')).toBe(true)
  })

  it('can be shown alone, archived ones too', () => {
    const archivedBare = testProject('m', {
      name: '',
      code: 'AG100941.001',
      categoryId: C.offer,
      status: 'archived'
    })
    const both = { ...input, projects: [...input.projects, archivedBare] }
    expect(ids({ ...both, filter: 'unnamed' })).toEqual([['n', 'm']])
    expect(ids({ ...both, filter: 'unnamed', query: '941' })).toEqual([['m']])
  })
})

describe('projects without a receiver', () => {
  it('can be shown alone, archived ones too', () => {
    const lost = testProject('q', {
      name: 'Quiet',
      code: ' ',
      categoryId: C.offer,
      status: 'archived'
    })
    // zulu has no receiver; alpha, beta, old and orphan have one.
    expect(ids({ ...base, projects: [...base.projects, lost], filter: 'noReceiver' })).toEqual([
      ['q', 'z']
    ])
  })
})

describe('projects with sub-positions without a name', () => {
  const sub = (id: string, name: string) => ({ id, name, ending: '.3.00.05' })
  const numbered = testProject('s1', {
    code: 'AF100100',
    categoryId: C.offer,
    subPositions: [sub('x', '.3.00.05')]
  })
  const named = testProject('s2', {
    code: 'AF100200',
    categoryId: C.offer,
    subPositions: [sub('y', 'Construction')]
  })
  const input = { ...base, projects: [...base.projects, numbered, named] }

  it('can be shown alone', () => {
    expect(ids({ ...input, filter: 'unnamedSubs' })).toEqual([['s1']])
  })
})
