import { describe, expect, it } from 'vitest'
import { CATEGORY_IDS } from '../defaults'
import { dayEntry, iv, testData, testProject, withDays } from '../demo/fixtures'
import type { AppData } from '../types'
import { projectUsage, recentProjectIds } from './projectUsage'
import { seriesByBucket } from './series'
import { summarizeRange } from './totals'

const TODAY = '2026-11-11' // Wednesday

function sample(): AppData {
  const data = testData(TODAY)
  data.projects.projects = [
    testProject('p-alpha', { name: 'Plant Alpha' }),
    testProject('p-meet', { name: 'Meetings', categoryId: CATEGORY_IDS.costCenter }),
    testProject('p-old', { name: 'Plant Delta', status: 'archived' })
  ]
  withDays(data, [
    dayEntry('2026-10-30', [iv('07:00', '12:00')], { allocations: [{ projectId: 'p-old', hc: 500 }] }),
    dayEntry('2026-11-02', [iv('07:00', '16:30', 'homeoffice')], {
      allocations: [
        { projectId: 'p-alpha', hc: 600 },
        { projectId: 'p-meet', hc: 300 }
      ]
    }),
    dayEntry('2026-11-03', [], { absence: { type: 'vacation' } }),
    dayEntry('2026-11-04', [], { absence: { type: 'sick' } }),
    dayEntry('2026-11-05', [], { absence: { type: 'flextime' } }),
    dayEntry('2026-11-06', [iv('07:00', '12:00')], { allocations: [{ projectId: 'p-meet', hc: 200 }] }),
    dayEntry('2026-11-09', [iv('07:00', '12:00')], {
      allocations: [
        { projectId: 'p-alpha', hc: 250 },
        { projectId: 'p-alpha', hc: 250 }
      ]
    }),
    dayEntry('2026-11-20', [], { absence: { type: 'vacation' } })
  ])
  data.bookings.records.push({
    id: 'b',
    createdAt: '2026-11-07T10:00:00',
    from: '2026-11-02',
    to: '2026-11-06',
    periodLabel: '',
    lines: [],
    items: [{ date: '2026-11-02', projectId: 'p-alpha', hc: 600 }]
  })
  return data
}

describe('summarizeRange', () => {
  it('sums a month', () => {
    const s = summarizeRange(sample(), { from: '2026-11-01', to: '2026-11-30' }, TODAY)
    expect(s.workedHc).toBe(900 + 500 + 500)
    // Nov 1 is a Sunday holiday; target counts Nov 2..11 only: 7 Mon-Thu + 1 Friday
    expect(s.targetHc).toBe(850 * 7 + 450)
    expect(s.holidayCount).toBe(0)
    expect(s.vacationDays).toBe(2)
    expect(s.vacationHc).toBe(850 + 450) // Tue Nov 3 + planned Fri Nov 20
    expect(s.sickDays).toBe(1)
    expect(s.flextimeDays).toBe(1)
    expect(s.workedDays).toBe(3)
    expect(s.homeOfficeDays).toBe(1)
    expect(s.allocatedHc).toBe(1600)
    expect(s.unassignedHc).toBe(300) // Nov 6: 500 worked, 200 allocated
    expect(s.bookedHc).toBe(600)
    expect(s.flexDeltaHc).toBe(50 - 850 + 50 - 350) // Nov 2, 5, 6, 9
    expect(s.byProject).toEqual([
      { projectId: 'p-alpha', hc: 1100 },
      { projectId: 'p-meet', hc: 500 }
    ])
    expect(s.byCategory).toEqual([
      { categoryId: CATEGORY_IDS.costCenter, hc: 500 },
      { categoryId: CATEGORY_IDS.execution, hc: 1100 }
    ])
  })
  it('counts holidays on working days', () => {
    const s = summarizeRange(testData(TODAY), { from: '2026-12-01', to: '2026-12-31' }, TODAY)
    // Dec 8 (Tue), 24 (Thu), 25 (Fri), 31 (Thu); Dec 26 is a Saturday
    expect(s.holidayCount).toBe(4)
    expect(s.targetHc).toBe(0) // all in the future
  })
})

describe('seriesByBucket', () => {
  it('groups by ISO week and clips to the range', () => {
    const rows = seriesByBucket(sample(), { from: '2026-10-28', to: '2026-11-11' }, 'week', TODAY)
    expect(rows.map((r) => r.key)).toEqual(['2026-W44', '2026-W45', '2026-W46'])
    expect(rows[0]!.label).toBe('KW 44')
    expect(rows[0]!.range).toEqual({ from: '2026-10-28', to: '2026-11-01' })
    expect(rows[1]!.workedHc).toBe(1400)
    expect(rows[1]!.byCategory).toEqual({ [CATEGORY_IDS.execution]: 600, [CATEGORY_IDS.costCenter]: 500 })
    expect(rows[2]!.range).toEqual({ from: '2026-11-09', to: '2026-11-11' })
    expect(rows[2]!.targetHc).toBe(850 * 3)
  })
  it('groups by month across a year boundary', () => {
    const rows = seriesByBucket(sample(), { from: '2026-12-15', to: '2027-01-10' }, 'month', TODAY)
    expect(rows.map((r) => [r.key, r.label])).toEqual([
      ['2026-12', 'Dec 2026'],
      ['2027-01', 'Jan 2027']
    ])
    expect(rows[1]!.range).toEqual({ from: '2027-01-01', to: '2027-01-10' })
  })
  it('returns nothing for an empty range', () => {
    expect(seriesByBucket(sample(), { from: '2026-02-01', to: '2026-01-01' }, 'week', TODAY)).toEqual([])
  })
})

describe('project usage', () => {
  it('summarizes all days', () => {
    const u = projectUsage(sample())
    expect(u.get('p-alpha')).toEqual({ totalHc: 1100, firstDate: '2026-11-02', lastDate: '2026-11-09', dayCount: 2 })
    expect(u.get('p-old')?.dayCount).toBe(1)
    expect(projectUsage(testData(TODAY)).size).toBe(0)
  })
  it('lists recent active projects', () => {
    const data = sample()
    expect(recentProjectIds(data, '2026-11-11', 14)).toEqual(['p-alpha', 'p-meet'])
    expect(recentProjectIds(data, '2026-11-09', 14)).toEqual(['p-meet', 'p-alpha'])
    // tie on the same day -> more hours first
    expect(recentProjectIds(data, '2026-11-03', 14)).toEqual(['p-alpha', 'p-meet'])
    expect(recentProjectIds(data, '2026-11-02', 2)).toEqual([]) // archived p-old excluded
  })
})
