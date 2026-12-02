import { describe, expect, it } from 'vitest'
import { testData } from '../../demo/fixtures'
import type { AppData, Hc, IsoDate } from '../../types'
import { planSapBookings } from './plan'
import { fileInput, sapData, TODAY, workDays } from './sapTestData'
import type { SapBookingsFileInput, SapFilePlan } from './types'

/** Fictitious receivers and numbers only. */

const sum = (list: number[]) => list.reduce((s, v) => s + v, 0)

function plan(data: AppData, files: SapBookingsFileInput[], unknown = {}) {
  return planSapBookings(data, { files, unknown }, TODAY)
}

function rowOf(file: SapFilePlan, receiver: string) {
  return file.rows.find((r) => r.target.receiver === receiver)
}

function setDay(data: AppData, date: IsoDate, projectId: string, hc: Hc): void {
  const year = date.slice(0, 4)
  const entry = data.days[year]?.[date] ?? { date, intervals: [], allocations: [] }
  data.days[year] = {
    ...data.days[year],
    [date]: { ...entry, allocations: [...entry.allocations, { projectId, hc }] }
  }
}

describe('planSapBookings: matching', () => {
  it('matches with and without "M"; the newest SAP spelling wins both ways, the old one is kept', () => {
    const p = plan(sapData(), [
      fileInput([
        { code: 'AG100100.010', hours: '10' },
        { code: 'MAG100200.020', hours: '5' },
        { code: 'AF100400.3.00.07', hours: '8' }
      ])
    ])
    const f = p.files[0]
    expect(rowOf(f, 'AG100100.010')?.target).toMatchObject({
      projectId: 'prj-pump',
      spelling: { kind: 'newCode', code: 'AG100100.010', earlier: 'MAG100100.010', from: '2026-10' }
    })
    expect(rowOf(f, 'MAG100200.020')?.target).toMatchObject({
      projectId: 'prj-filter',
      activates: true,
      spelling: { kind: 'newCode', code: 'MAG100200.020', earlier: 'AG100200.020', from: '2026-10' }
    })
    expect(rowOf(f, 'AF100400.3.00.07')?.target).toMatchObject({
      projectId: 'prj-hall',
      newSubPosition: true,
      subPositionName: 'Plant design',
      spelling: { kind: 'newCode', code: 'AF100400', earlier: 'MAF100400', from: '2026-10' }
    })
    expect(p.changes.spellings.find((c) => c.projectId === 'prj-hall')?.after).toEqual([
      { code: 'MAF100400' },
      { code: 'AF100400', from: '2026-10' }
    ])
    expect(p.changes.spellings).toHaveLength(3)
    expect(p.changes.activations).toEqual(['prj-filter'])
  })

  it('keeps the stored spelling when the project has hours after the file, the old one is learned', () => {
    const data = sapData()
    setDay(data, '2026-11-05', 'prj-pump', 200)
    const p = plan(data, [fileInput([{ code: 'AG100100.010', hours: '10' }])])
    expect(p.files[0].rows[0].target.spelling).toEqual({
      kind: 'earlier',
      code: 'AG100100.010',
      until: '2026-10'
    })
    expect(p.changes.spellings[0].after).toEqual([
      { code: 'AG100100.010' },
      { code: 'MAG100100.010', from: '2026-11' }
    ])
  })

  it('finds sub-positions by ending and plans a missing one', () => {
    const f = plan(sapData(), [
      fileInput([
        { code: 'AF100300.3.00.05.02', hours: '4' },
        { code: 'MAF100300.3.00.09', hours: '2' }
      ])
    ]).files[0]
    expect(rowOf(f, 'AF100300.3.00.05.02')?.target).toMatchObject({
      projectId: 'prj-cool',
      subPositionId: 'sub-cool-layout',
      newSubPosition: false
    })
    expect(rowOf(f, 'MAF100300.3.00.09')?.target).toMatchObject({
      projectId: 'prj-cool',
      newSubPosition: true,
      subPositionName: '.3.00.09',
      ending: '.3.00.09'
    })
  })

  it('offers unknown receivers as new projects, or skips them', () => {
    const files = [
      fileInput([
        { code: 'AF100977.3.00.07', hours: '10' },
        { code: 'AF100977.3.00.05.02', hours: '2' },
        { code: 'AG100940.001', hours: '7,5' }
      ])
    ]
    const created = plan(sapData(), files)
    expect(created.files[0].unknown).toMatchObject([
      {
        key: 'AF100977',
        code: 'AF100977',
        hc: 1200,
        withSubPositions: true,
        subPositionNames: ['Plant design', 'Layout planning'],
        choice: { create: true, name: '' }
      },
      { key: 'AG100940.001', code: 'AG100940.001', hc: 750, withSubPositions: false }
    ])
    expect(created.files[0].importedHc).toBe(1950)
    expect(created.files[0].skippedHc).toBe(0)
    expect(created.changes.newProjects).toHaveLength(2)

    const skipped = plan(sapData(), files, {
      'AG100940.001': { create: false, name: '' },
      AF100977: { create: true, name: 'Cooling tower' }
    })
    expect(skipped.files[0].skippedHc).toBe(750)
    expect(skipped.files[0].importedHc).toBe(1200)
    expect(rowOf(skipped.files[0], 'AF100977.3.00.07')?.target.projectName).toBe('Cooling tower')
  })

  it('tells projects on one cost center apart by the name in the booking text', () => {
    const f = plan(sapData(), [
      fileInput([
        { code: '4711', hours: '3', text: 'Muster: Oktober 2026 - Training' },
        { code: '4711', hours: '2', text: 'Muster: Oktober 2026 - Meetings' },
        { code: '4711', hours: '1', text: 'Muster: Oktober 2026' }
      ])
    ]).files[0]
    expect(f.rows.map((r) => [r.target.projectId, r.totalHc])).toEqual([
      ['prj-train', 300],
      ['prj-meet', 300]
    ])
  })

  it('nets correction lines per receiver and lists what cannot be entered', () => {
    const f = plan(sapData(), [
      fileInput([
        { code: 'AG100100.010', hours: '10' },
        { code: 'AG100100.010', hours: '2,5-' },
        { code: 'AG100200.020', hours: '1-' },
        { code: 'AF100300.3.00.07', hours: '3' },
        { code: 'AF100300.3.00.07', hours: '3-' }
      ])
    ]).files[0]
    expect(f.rows.map((r) => [r.target.receiver, r.totalHc])).toEqual([['AG100100.010', 750]])
    expect(f.notEntered).toEqual([
      { receiver: 'AG100200.020', hc: -100 },
      { receiver: 'AF100300.3.00.07', hc: 0 }
    ])
    expect(f.correctionLines).toBe(3)
  })
})

describe('planSapBookings: spreading a month', () => {
  it('spreads each row exactly to its SAP total, by worked hours', () => {
    const f = plan(sapData(), [
      fileInput([
        { code: 'AG100100.010', hours: '7' },
        { code: 'AF100300.3.00.07', hours: '48,000' },
        { code: 'AF100300.3.00.05.02', hours: '12,5' },
        { code: '4711', hours: '0,01' }
      ])
    ]).files[0]
    expect(f.segments).toHaveLength(5)
    expect(f.basis).toBe('worked')
    for (const row of f.rows) expect(sum(row.perSegmentHc)).toBe(row.totalHc)
    expect(f.importedHc).toBe(700 + 4800 + 1250 + 1)
    expect(sum(f.onProjectsHc)).toBe(f.importedHc)
    // About the same share in every week: the 2-day part gets less than a full week.
    const big = rowOf(f, 'AF100300.3.00.07')!.perSegmentHc
    expect(big[0]).toBeLessThan(big[1])
    expect(big[1]).toBe(big[2])
    expect(f.overHc).toEqual([0, 0, 0, 0, 0])
    expect(sum(f.istHc)).toBeGreaterThan(f.importedHc)
  })

  it('spreads a month without worked hours by target hours', () => {
    const data = sapData()
    delete data.days['2026']
    const f = plan(data, [fileInput([{ code: 'AG100100.010', hours: '20' }])]).files[0]
    expect(f.basis).toBe('target')
    expect(sum(f.rows[0].perSegmentHc)).toBe(2000)
    expect(f.overHc.every((v) => v > 0 || f.istHc.every((i) => i === 0))).toBe(true)
  })

  it('shows weeks with more on projects than worked', () => {
    const data = workDays(testData(TODAY, [2026]), '2026-10-05', '2026-10-09', 4)
    data.projects.projects = sapData().projects.projects
    const f = plan(data, [fileInput([{ code: 'AG100100.010', hours: '30' }])]).files[0]
    expect(f.rows[0].perSegmentHc).toEqual([0, 3000, 0, 0, 0])
    expect(f.overHc[1]).toBe(3000 - f.istHc[1])
  })
})
