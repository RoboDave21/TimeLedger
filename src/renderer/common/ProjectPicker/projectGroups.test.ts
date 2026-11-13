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
  groups.map((g) => `${g.label}: ${g.items.map((p) => p.id).join(',')}`)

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
    expect(all.flatMap((g) => g.items.map((p) => p.id))).toContain('o')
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
