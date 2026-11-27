import { describe, expect, it } from 'vitest'
import { defaultAppData } from '../defaults'
import { dayEntry, testProject, withDays } from '../demo'
import { buildAreaFile, parseAreaFile } from './areaFile'
import { planAreaImport } from './importArea'
import { matchProjects } from './projectMatch'

/**
 * Which project of an area file is which here (review finding of 0.5.2,
 * package W3): several projects on one receiver are never guessed.
 * Fictitious projects.
 */

const TODAY = '2026-11-27'
const DATE = '2026-11-16'

function timesFile(project: ReturnType<typeof testProject>) {
  const source = defaultAppData(TODAY)
  source.projects.projects = [project]
  withDays(source, [dayEntry(DATE, [], { allocations: [{ projectId: project.id, hc: 225 }] })])
  const parsed = parseAreaFile(JSON.stringify(buildAreaFile(source, 'times', 'demo')), 'times')
  if (!parsed.ok) throw new Error('generated file refused')
  return parsed.file
}

function local() {
  const data = defaultAppData(TODAY)
  data.projects.projects = [
    testProject('local-a', { name: 'Demo A', code: 'DEMO1' }),
    testProject('local-b', { name: 'Demo B', code: 'DEMO1' })
  ]
  return data
}

describe('a receiver several projects share', () => {
  it('takes the project with the same name, not the first one', () => {
    const file = timesFile(testProject('external-b', { name: 'Demo B', code: 'DEMO1' }))
    const { data, preview } = planAreaImport(local(), file, false)
    expect(data.days['2026']![DATE]!.allocations).toEqual([{ projectId: 'local-b', hc: 225 }])
    expect(preview.ambiguous).toEqual([])
  })

  it('with no name matching it asks: nothing is guessed', () => {
    const file = timesFile(testProject('external-c', { name: 'Demo C', code: 'DEMO1' }))
    const open = planAreaImport(local(), file, false)
    expect(open.preview.ambiguous).toEqual([
      {
        fileId: 'external-c',
        name: 'Demo C',
        code: 'DEMO1',
        candidates: [
          { id: 'local-a', name: 'Demo A' },
          { id: 'local-b', name: 'Demo B' }
        ]
      }
    ])
    const chosen = planAreaImport(local(), file, false, { 'external-c': 'local-b' })
    expect(chosen.preview.ambiguous[0]!.choice).toBe('local-b')
    expect(chosen.data.days['2026']![DATE]!.allocations).toEqual([
      { projectId: 'local-b', hc: 225 }
    ])
    const asNew = planAreaImport(local(), file, false, { 'external-c': '' })
    expect(asNew.data.projects.projects).toHaveLength(3)
    expect(asNew.data.days['2026']![DATE]!.allocations[0]!.projectId).toBe('external-c')
  })
})

describe('the other steps', () => {
  it('the same id first, then a receiver only one project has (a renamed project)', () => {
    const here = [testProject('p1', { name: 'Old name', code: 'AG100100.010' })]
    const pairs = matchProjects(here, [
      testProject('x1', { name: 'New name', code: 'MAG100100.010' })
    ])
    expect(pairs[0]!.hit?.id).toBe('p1')
    expect(
      matchProjects(here, [testProject('p1', { name: 'Other', code: '9999' })])[0]!.hit?.id
    ).toBe('p1')
  })

  it('two file projects on one receiver only one project here has: by name, the other asks', () => {
    const here = [testProject('p1', { name: 'Demo A', code: 'DEMO1' })]
    const pairs = matchProjects(here, [
      testProject('x2', { name: 'Demo B', code: 'DEMO1' }),
      testProject('x1', { name: 'Demo A', code: 'DEMO1' })
    ])
    expect(pairs.map((x) => x.hit?.id)).toEqual([undefined, 'p1'])
    expect(pairs[0]!.ambiguous).toBeUndefined()
  })
})
