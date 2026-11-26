import { describe, expect, it } from 'vitest'
import type { Category, Project } from '@shared/types'
import { buildProjectGroups } from './projectGroups'

const cat = (id: string, name: string, sortIndex: number): Category => ({
  id,
  name,
  color: '#888888',
  appendProjectNameToText: false,
  sortIndex
})

const proj = (
  id: string,
  name: string,
  categoryId: string,
  extra: Partial<Project> = {}
): Project => ({
  id,
  name,
  code: `C-${id}`,
  categoryId,
  status: 'active',
  pinned: false,
  createdAt: '2026-01-01T00:00:00.000Z',
  ...extra
})

const categories = [cat('dev', 'Development', 1), cat('cc', 'Cost centers', 0)]
const projects = [
  proj('a', 'Alpha', 'dev'),
  proj('b', 'beta', 'dev', { pinned: true }),
  proj('t', 'Training', 'cc', { code: 'CC-4711' }),
  proj('o', 'Old thing', 'dev', { status: 'archived' }),
  proj('x', 'Orphan', 'missing')
]

const labels = (groups: ReturnType<typeof buildProjectGroups>) =>
  groups.map((g) => `${g.label}: ${g.items.map((i) => i.key).join(',')}`)

describe('buildProjectGroups', () => {
  it('orders Pinned, Recent, categories by sort index, then Other; each project once', () => {
    const groups = buildProjectGroups({ projects, categories, query: '', recentIds: ['t', 'b'] })
    expect(labels(groups)).toEqual(['Pinned: b', 'Recent: t', 'Development: a', 'Other: x'])
  })

  it('can leave out the Pinned group; pinned projects then sit in their category', () => {
    const groups = buildProjectGroups({
      projects,
      categories,
      query: '',
      recentIds: ['t'],
      hidePinned: true
    })
    expect(labels(groups)).toEqual(['Recent: t', 'Development: a,b', 'Other: x'])
  })

  it('hides archived projects unless asked', () => {
    const all = buildProjectGroups({ projects, categories, query: '', includeArchived: true })
    expect(all.flatMap((g) => g.items.map((i) => i.key))).toContain('o')
  })

  it('finds archived projects by a search when searchArchived is on', () => {
    const none = buildProjectGroups({ projects, categories, query: '', searchArchived: true })
    expect(labels(none)).not.toContain('Development: a,o')
    const found = buildProjectGroups({ projects, categories, query: 'old', searchArchived: true })
    expect(labels(found)).toEqual(['Development: o'])
    expect(buildProjectGroups({ projects, categories, query: 'old' })).toEqual([])
  })

  it('searches name and code; every word must match', () => {
    const byCode = buildProjectGroups({ projects, categories, query: '4711' })
    expect(labels(byCode)).toEqual(['Cost centers: t'])
    const twoWords = buildProjectGroups({ projects, categories, query: 'ALP c-a' })
    expect(labels(twoWords)).toEqual(['Development: a'])
    expect(buildProjectGroups({ projects, categories, query: 'alpha zzz' })).toEqual([])
  })

  it('leaves out excluded ids', () => {
    const groups = buildProjectGroups({ projects, categories, query: '', excludeIds: ['a', 'b'] })
    expect(labels(groups)).toEqual(['Cost centers: t', 'Other: x'])
  })
})

describe('buildProjectGroups with sub-positions', () => {
  const af = proj('f', 'Cooling North', 'dev', {
    code: 'AF100001',
    subPositions: [
      { id: 's1', name: 'Plant design', ending: '.3.00.07' },
      { id: 's2', name: 'Layout planning', ending: '.3.00.05.02' }
    ]
  })
  const list = [...projects, af]

  it('lists a project with sub-positions as a heading with its sub-positions below', () => {
    const groups = buildProjectGroups({ projects: list, categories, query: '', hidePinned: true })
    expect(labels(groups)).toContain('Development: a,b,dev:f,f/s1,f/s2')
    const heading = groups.flatMap((g) => g.items).find((i) => i.key === 'dev:f')
    expect(heading?.kind).toBe('heading')
  })

  it('shows a recent sub-position alone and leaves it out below its project', () => {
    const groups = buildProjectGroups({
      projects: list,
      categories,
      query: '',
      recentIds: ['f/s2', 'f'],
      hidePinned: true
    })
    expect(labels(groups)).toEqual([
      'Recent: f/s2',
      'Cost centers: t',
      'Development: a,b,dev:f,f/s1',
      'Other: x'
    ])
  })

  it('leaves out sub-positions that are rows already, and the heading with the last one', () => {
    const groups = buildProjectGroups({
      projects: list,
      categories,
      query: '',
      excludeIds: ['f/s1', 'f/s2'],
      hidePinned: true
    })
    expect(labels(groups)).toContain('Development: a,b')
  })

  it('finds sub-positions by name and full receiver', () => {
    const byName = buildProjectGroups({ projects: list, categories, query: 'layout' })
    expect(labels(byName)).toEqual(['Development: dev:f,f/s2'])
    const byReceiver = buildProjectGroups({ projects: list, categories, query: 'AF100001.3.00.07' })
    expect(labels(byReceiver)).toEqual(['Development: dev:f,f/s1'])
    const byProject = buildProjectGroups({ projects: list, categories, query: 'cooling' })
    expect(labels(byProject)).toEqual(['Development: dev:f,f/s1,f/s2'])
  })

  it('shows the current target in "Now" (empty query only) and nowhere else', () => {
    const groups = buildProjectGroups({
      projects: list,
      categories,
      query: '',
      currentKey: 'f/s1',
      recentIds: ['f/s1', 'a'],
      hidePinned: true
    })
    expect(labels(groups)).toEqual([
      'Now: now:f/s1',
      'Recent: a',
      'Cost centers: t',
      'Development: b,dev:f,f/s2',
      'Other: x'
    ])
    expect(groups[0]!.items[0]).toMatchObject({ kind: 'sub', alone: true, current: true })
    const typed = buildProjectGroups({
      projects: list,
      categories,
      query: 'cool',
      currentKey: 'f/s1'
    })
    expect(labels(typed)).toEqual(['Development: dev:f,f/s2'])
  })
})
