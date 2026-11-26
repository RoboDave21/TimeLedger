import { describe, expect, it } from 'vitest'
import { testData, testProject } from '../demo/fixtures'
import type { AppData } from '../types'
import { sameJson } from '../util/sameJson'
import { areaFileText, buildAreaFile, parseAreaFile } from './areaFile'
import { record, sampleData, TODAY } from './dataAreasTestData'
import { planAreaImport } from './importArea'
import { deleteArea } from './remove'
import type { AreaFile, AreaKind } from './types'

/** Export -> text -> read, like the app does. */
function exported(data: AppData, area: AreaKind): AreaFile {
  const parsed = parseAreaFile(areaFileText(buildAreaFile(data, area, '0.5.1')), area)
  if (!parsed.ok) throw new Error(parsed.error)
  return parsed.file
}

describe('importing an area file', () => {
  it('into the same data changes nothing (every area, add and replace)', () => {
    for (const area of ['projects', 'times', 'bookings'] as const) {
      for (const replace of [false, true]) {
        const data = sampleData()
        const { data: after, preview } = planAreaImport(data, exported(data, area), replace)
        expect(sameJson(after, data), `${area} replace=${replace}`).toBe(true)
        expect(preview.projects.added).toBe(0)
        const items = preview.days ?? preview.records ?? preview.projects
        expect(items.updated + items.added + items.removed).toBe(0)
      }
    }
  })

  it('round trip: delete an area, import its file, everything is back', () => {
    for (const area of ['projects', 'times', 'bookings'] as const) {
      const data = sampleData()
      const file = exported(data, area)
      const empty = deleteArea(data, area)
      const back = planAreaImport(empty, file, false).data
      const expected =
        area === 'projects'
          ? { ...data, days: empty.days, weekAllocations: {}, bookings: empty.bookings }
          : data
      expect(sameJson(back, expected), area).toBe(true)
    }
  })

  it('a times file adds the projects it needs to an empty TimeLedger', () => {
    const data = sampleData()
    const fresh = testData(TODAY)
    const { data: after, preview } = planAreaImport(fresh, exported(data, 'times'), false)
    expect(preview.projects.added).toBe(2)
    expect(preview.days).toEqual({ added: 4, updated: 0, unchanged: 0, removed: 0 })
    expect(preview.weeks).toEqual({ added: 1, updated: 0, unchanged: 0, removed: 0 })
    expect(after.projects.projects.map((p) => p.name)).toEqual(['Alpha', 'Beta'])
    expect(sameJson(after.days, data.days)).toBe(true)
  })

  it('a bookings file into an empty TimeLedger keeps ids and links', () => {
    const data = sampleData()
    const { data: after, preview } = planAreaImport(
      testData(TODAY),
      exported(data, 'bookings'),
      false
    )
    expect(preview.records?.added).toBe(3)
    expect(sameJson(after.bookings, data.bookings)).toBe(true)
  })

  it('matches projects by receiver (with "M"), by name, sub-positions by ending, and moves hours onto them', () => {
    const data = sampleData()
    const here = testData(TODAY)
    here.projects.projects = [
      testProject('prj-x', { name: 'Alpha (old name)', code: 'MAG100200.010' }),
      testProject('prj-y', {
        name: 'beta',
        code: '',
        subPositions: [{ id: 'sub-z', name: 'Bau', ending: '.3.00.08' }]
      })
    ]
    const { data: after, preview } = planAreaImport(here, exported(data, 'times'), false)
    expect(preview.projects).toMatchObject({ added: 0, updated: 1 })
    expect(after.projects.projects.map((p) => p.id)).toEqual(['prj-x', 'prj-y'])
    // The missing sub-position "Design" is added to Beta; "Build" maps onto "Bau".
    const beta = after.projects.projects[1]
    expect(beta.subPositions?.map((s) => s.name)).toEqual(['Bau', 'Design'])
    expect(after.projects.projects[0].name).toBe('Alpha (old name)')
    const design = beta.subPositions?.[1].id
    expect(after.days['2026']['2026-10-05'].allocations).toEqual([
      { projectId: 'prj-x', hc: 400, note: 'Review' },
      { projectId: 'prj-y', subPositionId: design, hc: 300 }
    ])
    expect(after.days['2026']['2026-10-06'].allocations).toEqual([
      { projectId: 'prj-y', subPositionId: 'sub-z', hc: 800 }
    ])
    expect(after.weekAllocations['2026-10-12']).toEqual([{ projectId: 'prj-x', hc: 1000 }])
  })

  it('a projects file updates matched projects, adds new ones, deletes nothing', () => {
    const data = sampleData()
    const file = exported(data, 'projects')
    const here = sampleData()
    here.projects.projects[0] = { ...here.projects.projects[0], name: 'Alpha old' }
    here.projects.projects.push(testProject('prj-c', { name: 'Gamma', code: 'AG999999.010' }))
    if (file.area !== 'projects') throw new Error('area')
    file.content.projects.push(testProject('prj-d', { name: 'Delta', code: 'AG555555.010' }))
    const { data: after, preview } = planAreaImport(here, file, false)
    expect(preview.projects).toEqual({ added: 1, updated: 1, unchanged: 1, removed: 0 })
    expect(after.projects.projects.map((p) => p.name)).toEqual(['Alpha', 'Beta', 'Gamma', 'Delta'])
  })

  it('a projects file with replace deletes the others with their hours and bookings', () => {
    const data = sampleData()
    const onlyBeta = {
      ...data,
      projects: { ...data.projects, projects: [data.projects.projects[1]] }
    }
    const file = exported(onlyBeta, 'projects')
    const { data: after, preview } = planAreaImport(data, file, true)
    expect(preview.projects).toEqual({ added: 0, updated: 0, unchanged: 1, removed: 1 })
    expect(preview.removedImpact).toEqual({ hoursHc: 1400, recordsRemoved: 2, recordsChanged: 1 })
    expect(after.projects.projects.map((p) => p.id)).toEqual(['prj-b'])
    expect(after.weekAllocations).toEqual({})
    expect(after.days['2026']['2026-10-06'].allocations).toHaveLength(1)
  })

  it('times: days by date - added, updated, and with replace the rest removed', () => {
    const data = sampleData()
    const file = exported(data, 'times')
    const here = sampleData()
    here.days['2026']['2026-10-06'] = { ...here.days['2026']['2026-10-06'], note: 'changed' }
    delete here.days['2025']
    here.days['2026']['2026-11-02'] = {
      date: '2026-11-02',
      intervals: [],
      allocations: [],
      note: 'x'
    }
    const add = planAreaImport(here, file, false)
    expect(add.preview.days).toEqual({ added: 1, updated: 1, unchanged: 2, removed: 0 })
    expect(add.data.days['2026']['2026-11-02']).toBeDefined()
    expect(add.data.days['2026']['2026-10-06'].note).toBeUndefined()
    const rep = planAreaImport(here, file, true)
    expect(rep.preview.days?.removed).toBe(1)
    expect(rep.data.days['2026']['2026-11-02']).toBeUndefined()
  })

  it('bookings: by id, else by period and document number; links follow the ids here', () => {
    const data = sampleData()
    const file = exported(data, 'bookings')
    const here = testData(TODAY)
    here.projects = data.projects
    here.bookings.records = [
      record('bkg-other-id', { documentNo: '100200300', periodLabel: 'old' })
    ]
    const { data: after, preview } = planAreaImport(here, file, false)
    expect(preview.records).toEqual({ added: 2, updated: 1, unchanged: 0, removed: 0 })
    expect(after.bookings.records.map((r) => r.id)).toEqual(['bkg-other-id', 'bkg-2', 'bkg-3'])
    expect(after.bookings.records[0].periodLabel).toBe('Oktober 2026')
    expect(after.bookings.records[2].corrects).toEqual(['bkg-other-id'])
  })

  it('bookings with replace: only the file records remain', () => {
    const data = sampleData()
    const here = sampleData()
    here.bookings.records.push(record('bkg-9', { from: '2026-09-01', to: '2026-09-30' }))
    const { data: after, preview } = planAreaImport(here, exported(data, 'bookings'), true)
    expect(preview.records).toEqual({ added: 0, updated: 0, unchanged: 3, removed: 1 })
    expect(after.bookings.records.map((r) => r.id)).toEqual(['bkg-1', 'bkg-2', 'bkg-3'])
  })

  it('the id wins over the receiver: the same project with a new receiver is updated', () => {
    const data = sampleData()
    const here = testData(TODAY)
    here.projects.projects = [
      testProject('prj-a', { name: 'Something else', code: 'AG777777.010' })
    ]
    const { data: after, preview } = planAreaImport(here, exported(data, 'projects'), false)
    expect(preview.projects).toMatchObject({ added: 1, updated: 1 })
    expect(after.projects.projects.map((p) => [p.id, p.code])).toEqual([
      ['prj-a', 'AG100200.010'],
      ['prj-b', 'AF300400']
    ])
  })
})
