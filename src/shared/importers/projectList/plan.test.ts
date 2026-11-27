import { describe, expect, it } from 'vitest'
import { CATEGORY_IDS } from '../../defaults'
import { testData, testProject } from '../../demo/fixtures'
import type { AppData, Project } from '../../types'
import { applyProjectListPlan, suggestedCategory, type ProjectListApplyOptions } from './apply'
import { parseProjectList } from './parse'
import { planProjectListImport } from './plan'

/** Fictitious lists and projects only. */

function dataWith(...projects: Project[]): AppData {
  const data = testData('2026-11-23')
  data.projects.projects = projects
  return data
}

function plan(data: AppData, ...files: [string, string][]) {
  const lists = files.map(([name, text]) => parseProjectList(text, name))
  return planProjectListImport(lists, data.projects.projects)
}

function options(subPositionAnswers: Record<string, boolean> = {}): ProjectListApplyOptions {
  let n = 0
  return {
    subPositionAnswers,
    categoryByKind: { offer: CATEGORY_IDS.offer, execution: CATEGORY_IDS.execution },
    newId: () => `prj-new-${++n}`,
    createdAt: '2026-11-23T10:00:00.000Z',
    otherNamesNote: (names) => `Also: ${names.join(', ')}`
  }
}

describe('planProjectListImport', () => {
  it('counts recognised lines per file and plans new projects', () => {
    const p = plan(
      dataWith(),
      ['AG.txt', 'AG100100_010_Alpha\nAG100100_020_Beta\nnot a line'],
      ['AF.txt', 'AF200200_Gamma']
    )
    expect(p.files).toEqual([
      { file: 'AG.txt', recognised: 2 },
      { file: 'AF.txt', recognised: 1 }
    ])
    expect(p.recognised).toBe(3)
    expect(p.newProjects.map((n) => n.item.code)).toEqual([
      'AG100100.010',
      'AG100100.020',
      'AF200200'
    ])
    expect(p.skipped.map((s) => s.reason)).toEqual(['unrecognised'])
  })

  it('matches existing projects with and without a leading "M"', () => {
    const data = dataWith(
      testProject('prj-a', { code: 'MAG100100.010', name: 'Mine A' }),
      testProject('prj-b', { code: 'AG100100.020', name: 'Mine B' }),
      testProject('prj-c', { code: ' af200200 ', name: 'Mine C' }),
      testProject('prj-d', { code: 'AF300300', name: 'Mine D' })
    )
    const p = plan(data, [
      'list.txt',
      'AG100100_010_A\nMAG100100_020_B\nAF200200_C\nAF300300_D\nAG100100_030_E'
    ])
    expect(p.existing.map((e) => [e.item.code, e.projectId, e.viaM])).toEqual([
      ['AG100100.010', 'prj-a', true],
      ['MAG100100.020', 'prj-b', true],
      ['AF200200', 'prj-c', false],
      ['AF300300', 'prj-d', false]
    ])
    expect(p.newProjects.map((n) => n.item.code)).toEqual(['AG100100.030'])
  })

  it('matches an AF project with sub-positions by its project number', () => {
    const data = dataWith(
      testProject('prj-af', {
        code: 'MAF200200',
        subPositions: [{ id: 'sub-1', name: 'Design', ending: '.3.00.05' }]
      })
    )
    const p = plan(data, ['AF.txt', 'AF200200_Hall'])
    expect(p.existing).toHaveLength(1)
    expect(p.newProjects).toEqual([])
  })

  it('creates a number once; another name goes into the notes', () => {
    const p = plan(
      dataWith(),
      ['AG.txt', 'AG100100_010_Alpha\nAG100100_010_alpha  - Kopie\nAG100100 010 Alpha West'],
      ['more.txt', 'AG100100_010_Alpha West\nAG100100_010_Alpha North']
    )
    expect(p.newProjects).toHaveLength(1)
    expect(p.newProjects[0]!.otherNames).toEqual(['Alpha West', 'Alpha North'])
    expect(p.duplicates.map((d) => [d.item.file, d.item.line, d.sameName, d.first.line])).toEqual([
      ['AG.txt', 2, true, 1],
      ['AG.txt', 3, false, 1],
      ['more.txt', 1, false, 1],
      ['more.txt', 2, false, 1]
    ])
    expect(p.duplicates.every((d) => !d.firstExists)).toBe(true)
  })

  it('reports duplicates of a number the user already has without touching it', () => {
    const data = dataWith(testProject('prj-a', { code: 'AG100100.010', name: 'Mine' }))
    const p = plan(data, ['AG.txt', 'AG100100_010_Alpha\nAG100100_010_Other'])
    expect(p.existing).toHaveLength(1)
    expect(p.duplicates[0]).toMatchObject({ sameName: false, firstExists: true })
  })

  it('collects the tidied lines', () => {
    const p = plan(dataWith(), ['AG.txt', 'AG100100 010_A\nAG100100_020_B\nAF200200  C'])
    expect(p.tidied.map((t) => t.line)).toEqual([1, 3])
  })
})

describe('applyProjectListPlan', () => {
  it('adds archived projects in the chosen categories, AF ones with the sub-positions on "Yes"', () => {
    const data = dataWith(testProject('prj-a', { code: 'AG100100.010', name: 'Mine' }))
    data.settings.subPositions = {
      kinds: [
        {
          id: 'kind-af',
          prefixes: ['AF', 'MAF'],
          defaults: [
            { id: 'tpl-1', name: 'Plant design', ending: '.3.00.07' },
            { id: 'tpl-2', name: 'Layout', ending: '.3.00.08' }
          ]
        }
      ]
    }
    const p = plan(data, ['list.txt', 'AG100100_010_A\nAG100100_020_B\nAF200200_C\nAF200200_D'])
    const after = applyProjectListPlan(data, p, options({ 'kind-af': true }))
    const added = after.projects.projects.slice(1)
    expect(after.projects.projects[0]).toBe(data.projects.projects[0])
    expect(added.map((x) => [x.id, x.code, x.name, x.status, x.categoryId])).toEqual([
      ['prj-new-1', 'AG100100.020', 'B', 'archived', CATEGORY_IDS.offer],
      ['prj-new-2', 'AF200200', 'C', 'archived', CATEGORY_IDS.execution]
    ])
    expect(added[0]!.subPositions).toBeUndefined()
    expect(added[1]!.subPositions?.map((s) => [s.name, s.ending])).toEqual([
      ['Plant design', '.3.00.07'],
      ['Layout', '.3.00.08']
    ])
    expect(added[1]!.notes).toBe('Also: D')

    // "No" (or no answer): the new AF project gets no sub-positions.
    for (const answers of [{ 'kind-af': false }, {}] as Record<string, boolean>[]) {
      const without = applyProjectListPlan(data, p, options(answers)).projects.projects
      expect(without.map((x) => x.subPositions)).toEqual([undefined, undefined, undefined])
    }
  })

  it('returns the same data when there is nothing new', () => {
    const data = dataWith(testProject('prj-a', { code: 'AG100100.010' }))
    expect(applyProjectListPlan(data, plan(data, ['l', 'AG100100_010_A']), options())).toBe(data)
  })

  it('creates a deleted built-in category again', () => {
    const data = dataWith()
    data.projects.categories = data.projects.categories.filter((c) => c.id !== CATEGORY_IDS.offer)
    const after = applyProjectListPlan(data, plan(data, ['l', 'AG100100_010_A']), options())
    expect(after.projects.categories.some((c) => c.id === CATEGORY_IDS.offer)).toBe(true)
  })

  it('plans and applies 1000 lines quickly', () => {
    const lines: string[] = []
    for (let i = 0; i < 760; i++)
      lines.push(`AG${100000 + i}_${String(i % 1000).padStart(3, '0')}_Offer ${i}`)
    for (let i = 0; i < 240; i++) lines.push(`AF${300000 + i}_Execution ${i}`)
    const data = dataWith()
    const started = performance.now()
    const p = plan(data, ['big.txt', lines.join('\r\n')])
    const after = applyProjectListPlan(data, p, options())
    expect(after.projects.projects).toHaveLength(1000)
    expect(performance.now() - started).toBeLessThan(500)
  })
})

describe('suggestedCategory', () => {
  it('takes the category most projects of that kind are in', () => {
    const data = dataWith(
      testProject('a', { code: 'MAG100100.010', categoryId: CATEGORY_IDS.other }),
      testProject('b', { code: 'AG100100.020', categoryId: CATEGORY_IDS.other }),
      testProject('c', { code: 'AG100100.030', categoryId: CATEGORY_IDS.offer }),
      testProject('d', { code: 'AF200200', categoryId: CATEGORY_IDS.development })
    )
    expect(suggestedCategory(data.projects, 'offer')).toBe(CATEGORY_IDS.other)
    expect(suggestedCategory(data.projects, 'execution')).toBe(CATEGORY_IDS.development)
  })

  it('falls back to the built-in category, then a matching name, then the first', () => {
    const data = dataWith()
    expect(suggestedCategory(data.projects, 'offer')).toBe(CATEGORY_IDS.offer)
    const own = (id: string, name: string, sortIndex: number) => ({
      id,
      name,
      color: '#000000',
      appendProjectNameToText: false,
      sortIndex
    })
    const doc = { categories: [own('x', 'Misc', 0), own('y', 'Ausführung', 1)], projects: [] }
    expect(suggestedCategory(doc, 'execution')).toBe('y')
    expect(suggestedCategory(doc, 'offer')).toBe('x')
    expect(suggestedCategory({ categories: [], projects: [] }, 'offer')).toBe(CATEGORY_IDS.offer)
  })
})
