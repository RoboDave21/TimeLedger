import { describe, expect, it } from 'vitest'
import { CATEGORY_IDS } from '../defaults'
import {
  createDemoData,
  dayEntry,
  demoLegacyImport,
  iv,
  testData,
  testProject,
  withDays
} from '../demo'
import type { LegacyImportResult } from '../types'
import { applyLegacyPlan } from './legacyApply'
import { defaultLegacyOptions, planLegacyImport, type LegacyImportOptions } from './legacyPlan'

let counter = 0
const ids = { newId: () => `prj-new-${++counter}`, createdAt: '2026-11-14T10:00:00' }
const KEEP: LegacyImportOptions = {
  replaceExistingDays: false,
  replaceProfile: false,
  applyFlextimeStart: false
}

function result(over: Partial<LegacyImportResult> = {}): LegacyImportResult {
  return {
    fileName: 'Demo.xlsx',
    year: 2026,
    profile: {},
    projects: [],
    days: [],
    holidays: [],
    warnings: [],
    ...over
  }
}

function base() {
  const data = testData('2026-11-14')
  data.projects.projects = [
    testProject('alpha', { name: 'Plant Alpha', code: 'AB-1.010' }),
    testProject('train', { name: 'Training', code: '4711', categoryId: CATEGORY_IDS.costCenter })
  ]
  return withDays(data, [dayEntry('2026-03-02', [iv('08:00', '12:00')])])
}

describe('planLegacyImport - projects', () => {
  it('matches by code, then by name, within the same category', () => {
    const r = result({
      projects: [
        { key: 'a', name: 'Renamed', code: 'ab-1.010 ', categoryKey: 'execution', archived: false },
        { key: 'b', name: ' training ', code: '', categoryKey: 'costCenter', archived: false },
        { key: 'c', name: 'Plant Alpha', code: '', categoryKey: 'development', archived: true },
        { key: 'd', name: 'plant alpha', code: '', categoryKey: 'development', archived: true }
      ]
    })
    const plan = planLegacyImport(base(), r, KEEP, ids)
    expect(plan.projects.idByKey.a).toBe('alpha')
    expect(plan.projects.idByKey.b).toBe('train')
    expect(plan.projects.matchedKeys).toEqual(['a', 'b'])
    expect(plan.projects.newProjects).toHaveLength(1)
    expect(plan.projects.newProjects[0]).toMatchObject({
      name: 'Plant Alpha',
      categoryId: CATEGORY_IDS.development,
      status: 'archived'
    })
    expect(plan.projects.idByKey.d).toBe(plan.projects.idByKey.c)
  })

  it('finds a project that was moved to another category in the app', () => {
    const r = result({
      projects: [
        { key: 'a', name: 'Training', code: '4711', categoryKey: 'other', archived: false },
        { key: 'b', name: 'Training', code: '', categoryKey: 'other', archived: false }
      ]
    })
    const plan = planLegacyImport(base(), r, KEEP, ids)
    expect(plan.projects.idByKey.a).toBe('train')
    expect(plan.projects.matchedKeys).toEqual(['a'])
    expect(plan.projects.newProjects.map((p) => p.name)).toEqual(['Training'])
  })

  it('keeps cost center items with the same code apart', () => {
    const data = base()
    data.projects.projects.push(
      testProject('meet', { name: 'Meetings', code: '4711', categoryId: CATEGORY_IDS.costCenter })
    )
    const item = (key: string, name: string) =>
      ({ key, name, code: '4711', categoryKey: 'costCenter', archived: false }) as const
    const r = result({ projects: [item('m', 'Meetings'), item('t', 'Training'), item('v', 'Travel')] })
    const plan = planLegacyImport(data, r, KEEP, ids)
    expect(plan.projects.idByKey.m).toBe('meet')
    expect(plan.projects.idByKey.t).toBe('train')
    expect(plan.projects.newProjects.map((p) => p.name)).toEqual(['Travel'])
    const fresh = planLegacyImport(testData('2026-11-14'), r, KEEP, ids)
    expect(fresh.projects.newProjects.map((p) => p.name)).toEqual(['Meetings', 'Training', 'Travel'])
  })

  it('creates a deleted built-in category again', () => {
    const data = base()
    data.projects.categories = data.projects.categories.filter((c) => c.id !== CATEGORY_IDS.offer)
    const r = result({
      projects: [{ key: 'o', name: 'Offer X', code: '', categoryKey: 'offer', archived: false }]
    })
    const plan = planLegacyImport(data, r, KEEP, ids)
    expect(plan.projects.recreatedCategories.map((c) => c.id)).toEqual([CATEGORY_IDS.offer])
    const next = applyLegacyPlan(data, plan)
    expect(next.projects.categories.some((c) => c.id === CATEGORY_IDS.offer)).toBe(true)
  })
})

describe('planLegacyImport - days, holidays, profile, flextime', () => {
  const r = result({
    projects: [
      { key: 'a', name: 'Plant Alpha', code: 'AB-1.010', categoryKey: 'execution', archived: false }
    ],
    days: [
      {
        date: '2026-03-03',
        intervals: [iv('07:00', '15:00')],
        allocations: [{ projectKey: 'a', hc: 500 }]
      },
      {
        date: '2026-03-02',
        intervals: [iv('07:00', '09:00')],
        allocations: [{ projectKey: 'a', hc: 200 }]
      },
      { date: '2026-03-04', intervals: [], absence: { type: 'vacation' }, allocations: [] }
    ],
    holidays: [
      { date: '2026-01-01', name: 'Neujahr' },
      { date: '2026-03-05', name: 'Demo day' },
      { date: '2027-03-05', name: 'Demo day next year' }
    ],
    profile: { firstName: 'Jane', lastName: 'Roe', personnelNo: '9999' },
    flextimeStartBalanceHc: -350,
    flextimeStartDate: '2026-01-02'
  })

  it('keeps existing days by default and counts both', () => {
    const plan = planLegacyImport(base(), r, KEEP, ids)
    expect(plan.newDays).toBe(2)
    expect(plan.existingDays).toBe(1)
    expect(plan.entries.map((e) => e.date)).toEqual(['2026-03-03', '2026-03-04'])
    expect(plan.entries[0]!.allocations).toEqual([{ projectId: 'alpha', hc: 500 }])
    expect([plan.firstDate, plan.lastDate]).toEqual(['2026-03-02', '2026-03-04'])
    expect([plan.projectHc, plan.vacationDays, plan.flextimeDays]).toEqual([700, 1, 0])
  })

  it('replaces existing days when asked', () => {
    const plan = planLegacyImport(base(), r, { ...KEEP, replaceExistingDays: true }, ids)
    expect(plan.entries).toHaveLength(3)
    const next = applyLegacyPlan(base(), plan)
    expect(next.days['2026']!['2026-03-02']!.intervals).toEqual([iv('07:00', '09:00')])
  })

  it('adds only holidays not known yet (generating the year first)', () => {
    const plan = planLegacyImport(base(), r, KEEP, ids)
    expect(plan.holidays.map((h) => h.date)).toEqual(['2026-03-05', '2027-03-05'])
    const next = applyLegacyPlan(base(), plan)
    expect(next.holidays['2027']!.some((h) => h.date === '2027-01-01')).toBe(true)
    expect(next.holidays['2027']!.some((h) => h.date === '2027-03-05')).toBe(true)
  })

  it('fills empty profile fields only, unless replacing', () => {
    const data = base()
    data.settings.profile.personnelNo = ''
    const keep = planLegacyImport(data, r, KEEP, ids)
    expect(keep.profile).toEqual({ personnelNo: '9999' })
    expect(keep.profileConflicts).toEqual(['lastName'])
    const replace = planLegacyImport(data, r, { ...KEEP, replaceProfile: true }, ids)
    expect(replace.profile).toEqual({ lastName: 'Roe', personnelNo: '9999' })
  })

  it('takes the flextime start only when chosen; default only without a start balance', () => {
    const data = base()
    expect(defaultLegacyOptions(data, r).applyFlextimeStart).toBe(true)
    data.settings.flextime.startBalanceHc = 100
    expect(defaultLegacyOptions(data, r).applyFlextimeStart).toBe(false)
    const plan = planLegacyImport(data, r, { ...KEEP, applyFlextimeStart: true }, ids)
    expect(plan.flextime).toEqual({ startBalanceHc: -350, startDate: '2026-01-02' })
    expect(applyLegacyPlan(data, plan).settings.flextime.startBalanceHc).toBe(-350)
  })
})

describe('demo workbook result', () => {
  it('has existing and new projects and days against the demo data', () => {
    const data = createDemoData('2026-11-14')
    const plan = planLegacyImport(data, demoLegacyImport(data, '2026-11-14'), KEEP, ids)
    expect(plan.projects.matchedKeys.length).toBeGreaterThan(0)
    expect(plan.projects.newProjects.length).toBeGreaterThan(0)
    expect(plan.newDays).toBeGreaterThan(0)
    expect(plan.existingDays).toBeGreaterThan(0)
  })
})
