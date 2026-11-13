import { describe, expect, it } from 'vitest'
import { CATEGORY_IDS } from '../defaults'
import { dayEntry, iv, testData, testProject, withDays } from '../demo/fixtures'
import type { AppData } from '../types'
import { projectUsage, recentProjectIds } from './projectUsage'
import { seriesByBucket } from './series'
import { summarizeRange } from './totals'

/** Statistics with week-level allocations: they count on their segment start date. */

const TODAY = '2026-11-11'

function sample(): AppData {
  const data = testData(TODAY)
  data.projects.projects = [
    testProject('p-alpha'),
    testProject('p-meet', { categoryId: CATEGORY_IDS.costCenter })
  ]
  withDays(data, [
    // Week 44 spans October and November; 30 Oct is a Friday.
    dayEntry('2026-10-30', [iv('07:00', '12:00')], {
      allocations: [{ projectId: 'p-meet', hc: 100 }]
    }),
    dayEntry('2026-11-02', [iv('07:00', '15:30')]),
    dayEntry('2026-11-03', [iv('07:00', '10:00'), iv('10:00', '12:00', 'paidAbsence')])
  ])
  data.weekAllocations = {
    '2026-10-26': [{ projectId: 'p-alpha', hc: 300 }],
    '2026-11-02': [
      { projectId: 'p-alpha', hc: 600 },
      { projectId: 'p-meet', hc: 100 }
    ]
  }
  return data
}

describe('summarizeRange with week-level hours', () => {
  it('includes the segments whose start lies in the range', () => {
    const s = summarizeRange(sample(), { from: '2026-11-01', to: '2026-11-30' }, TODAY)
    // Worked without the 2 h doctor's visit; credited includes it.
    expect(s.workedHc).toBe(1100)
    expect(s.creditedHc).toBe(1300)
    expect(s.time.absenceByKind.doctor).toBe(200)
    expect(s.allocatedHc).toBe(700)
    expect(s.unassignedHc).toBe(400)
    expect(s.byProject).toEqual([
      { projectId: 'p-alpha', hc: 600 },
      { projectId: 'p-meet', hc: 100 }
    ])
    const oct = summarizeRange(sample(), { from: '2026-10-01', to: '2026-10-31' }, TODAY)
    expect(oct.allocatedHc).toBe(400)
    expect(oct.unassignedHc).toBe(100)
  })
})

describe('seriesByBucket with week-level hours', () => {
  it('puts them into the bucket of the segment start', () => {
    const rows = seriesByBucket(sample(), { from: '2026-10-01', to: '2026-11-30' }, 'month', TODAY)
    expect(rows[0]!.byCategory).toEqual({
      [CATEGORY_IDS.execution]: 300,
      [CATEGORY_IDS.costCenter]: 100
    })
    expect(rows[1]!.byCategory).toEqual({
      [CATEGORY_IDS.execution]: 600,
      [CATEGORY_IDS.costCenter]: 100
    })
    expect(rows[1]!.unassignedHc).toBe(400)
  })
})

describe('project usage with week-level hours', () => {
  it('counts them on the segment start', () => {
    const u = projectUsage(sample())
    expect(u.get('p-alpha')).toEqual({
      totalHc: 900,
      firstDate: '2026-10-26',
      lastDate: '2026-11-02',
      dayCount: 2
    })
    expect(recentProjectIds(sample(), '2026-11-02', 14)).toEqual(['p-meet', 'p-alpha'])
    expect(recentProjectIds(sample(), '2026-11-03', 14)).toEqual(['p-alpha', 'p-meet'])
  })
})
