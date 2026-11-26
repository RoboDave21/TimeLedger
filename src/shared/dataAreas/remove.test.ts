import { describe, expect, it } from 'vitest'
import { defaultCategories } from '../defaults'
import { record, sampleData } from './dataAreasTestData'
import { deleteArea, projectImpact, withoutProjectRefs } from './remove'
import { summarizeData } from './summary'

describe('deleting an area', () => {
  it('projects: takes their hours and bookings along, keeps clock times and notes', () => {
    const data = sampleData()
    const after = deleteArea(data, 'projects')
    expect(after.projects).toEqual({ categories: defaultCategories(), projects: [] })
    const day = after.days['2026']['2026-10-05']
    expect(day.allocations).toEqual([])
    expect(day.intervals).toHaveLength(1)
    expect(day.note).toBe('Workshop')
    expect(after.days['2026']['2026-10-06'].allocations).toEqual([])
    expect(after.weekAllocations).toEqual({})
    expect(after.bookings.records).toEqual([])
    expect(after.adjustments).toBe(data.adjustments)
  })

  it('a day left with nothing goes, and an untouched year keeps its identity', () => {
    const data = sampleData()
    data.days['2026']['2026-10-08'] = {
      date: '2026-10-08',
      intervals: [],
      allocations: [{ projectId: 'prj-a', hc: 100 }]
    }
    const after = withoutProjectRefs(data, new Set(['prj-a']))
    expect(after.days['2026']['2026-10-08']).toBeUndefined()
    expect(after.days['2025']).toBe(data.days['2025'])
  })

  it('removing one project keeps the other project items of a record and cleans links', () => {
    const data = sampleData()
    const after = withoutProjectRefs(data, new Set(['prj-a']))
    expect(after.bookings.records.map((r) => r.id)).toEqual(['bkg-2'])
    expect(after.bookings.records[0].items).toEqual([
      { date: '2026-10-06', projectId: 'prj-b', subPositionId: 'sub-2', hc: 800 }
    ])
    expect(projectImpact(data, new Set(['prj-a']))).toEqual({
      hoursHc: 1400,
      recordsRemoved: 2,
      recordsChanged: 1
    })
    const linked = withoutProjectRefs(
      {
        ...data,
        bookings: {
          records: [
            record('bkg-1'),
            record('bkg-4', { items: [{ date: '2026-10-06', projectId: 'prj-b', hc: 800 }] }),
            record('bkg-5', {
              corrects: ['bkg-1', 'bkg-4'],
              items: [{ date: '2026-10-05', projectId: 'prj-a', hc: -100 }]
            })
          ]
        }
      },
      new Set(['prj-b'])
    )
    expect(linked.bookings.records.map((r) => [r.id, r.corrects])).toEqual([
      ['bkg-1', undefined],
      ['bkg-5', ['bkg-1']]
    ])
  })

  it('times: every day and Whole week row; projects and bookings stay', () => {
    const data = sampleData()
    const after = deleteArea(data, 'times')
    expect(after.days).toEqual({})
    expect(after.weekAllocations).toEqual({})
    expect(after.projects).toBe(data.projects)
    expect(after.bookings).toBe(data.bookings)
  })

  it('bookings: every record, nothing else', () => {
    const data = sampleData()
    const after = deleteArea(data, 'bookings')
    expect(after.bookings.records).toEqual([])
    expect(after.days).toBe(data.days)
  })

  it('everything: all data, the settings and holidays stay', () => {
    const data = sampleData()
    const after = deleteArea(data, 'everything')
    const s = summarizeData(after)
    expect([s.projects, s.days, s.weeks, s.records, s.corrections, s.sapMonths]).toEqual([
      0, 0, 0, 0, 0, 0
    ])
    expect(after.settings).toBe(data.settings)
    expect(after.holidays).toBe(data.holidays)
  })

  it('summarizes the areas', () => {
    expect(summarizeData(sampleData())).toMatchObject({
      projects: 2,
      categories: 5,
      subPositions: 2,
      days: 4,
      years: [2025, 2026],
      weeks: 1,
      projectHc: 2500,
      records: 3,
      corrections: 1,
      sapMonths: 1,
      projectsImpact: { hoursHc: 2500, recordsRemoved: 3, recordsChanged: 0 }
    })
  })
})
