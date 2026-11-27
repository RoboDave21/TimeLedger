import { describe, expect, it } from 'vitest'
import { CATEGORY_IDS } from '../../defaults'
import { testData, testProject } from '../../demo/fixtures'
import type { AppData, Project } from '../../types'
import { applyProjectListPlan, type ProjectListApplyOptions } from './apply'
import { parseProjectList } from './parse'
import { planProjectListImport } from './plan'

/**
 * Projects the user has without a name (only their receiver, e.g. from the
 * SAP bookings import) get the list's name. Fictitious lists and projects only.
 */

function dataWith(...projects: Project[]): AppData {
  const data = testData('2026-11-23')
  data.projects.projects = projects
  return data
}

function plan(data: AppData, text: string) {
  return planProjectListImport([parseProjectList(text, 'list.txt')], data.projects.projects)
}

const options: ProjectListApplyOptions = {
  subPositionAnswers: {},
  categoryByKind: { offer: CATEGORY_IDS.offer, execution: CATEGORY_IDS.execution },
  newId: () => 'prj-new',
  createdAt: '2026-11-23T10:00:00.000Z',
  otherNamesNote: (names) => `Also: ${names.join(', ')}`
}

const sub = { id: 'sub-1', name: 'Plant design', ending: '.3.00.07' }
const bare = testProject('prj-bare', {
  name: '',
  code: 'MAG100100.010',
  categoryId: CATEGORY_IDS.costCenter,
  status: 'archived',
  color: '#123456'
})
const bareAf = testProject('prj-af', { name: ' ', code: 'AF200200', subPositions: [sub] })
const mine = testProject('prj-mine', { name: 'Mine', code: 'AG100100.020' })

describe('planProjectListImport: projects without a name', () => {
  it('plans the list name for them, never for a project with a name', () => {
    const p = plan(
      dataWith(bare, bareAf, mine),
      'AG100100_010_Pump station\nAF200200_Shaft\nAG100100_020_Other name\nAG300300_010_New one'
    )
    expect(p.named.map((n) => [n.projectId, n.item.name, n.viaM])).toEqual([
      ['prj-bare', 'Pump station', true],
      ['prj-af', 'Shaft', false]
    ])
    expect(p.existing.map((e) => e.projectId)).toEqual(['prj-mine'])
    expect(p.newProjects.map((n) => n.item.code)).toEqual(['AG300300.010'])
  })

  it('puts other names of the same number into its notes, like for new projects', () => {
    const p = plan(
      dataWith(bare),
      'AG100100_010_Pump station\nAG100100_010_Pump station - Kopie\nAG100100_010_Pumping'
    )
    expect(p.named[0]!.otherNames).toEqual(['Pumping'])
    expect(p.duplicates.map((d) => [d.sameName, d.firstExists])).toEqual([
      [true, false],
      [false, false]
    ])
  })
})

describe('applyProjectListPlan: projects without a name', () => {
  it('sets only the name (and notes) in one change, also with nothing new', () => {
    const data = dataWith({ ...bare, notes: 'Booked in 2024' }, bareAf, mine)
    const p = plan(data, 'AG100100_010_Pump station\nAG100100_010_Pumping\nAF200200_Shaft')
    expect(p.newProjects).toEqual([])
    const after = applyProjectListPlan(data, p, options)
    expect(after).not.toBe(data)
    const [named, namedAf, kept] = after.projects.projects
    expect(named).toEqual({
      ...bare,
      name: 'Pump station',
      notes: 'Booked in 2024\nAlso: Pumping'
    })
    expect(namedAf).toEqual({ ...bareAf, name: 'Shaft' })
    expect(kept).toBe(mine)
    expect(after.projects.projects).toHaveLength(3)
    expect(after.projects.categories).toEqual(data.projects.categories)
  })

  it('never overwrites a name given after planning', () => {
    const data = dataWith(bare)
    const p = plan(data, 'AG100100_010_Pump station')
    const renamed = dataWith({ ...bare, name: 'My own name' })
    const after = applyProjectListPlan(renamed, p, options)
    expect(after.projects.projects[0]!.name).toBe('My own name')
  })
})
