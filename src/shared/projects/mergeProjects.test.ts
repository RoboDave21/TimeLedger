import { describe, expect, it } from 'vitest'
import { bookedHc, bookedIndex } from '../booking/booked'
import { CATEGORY_IDS } from '../defaults'
import { dayEntry, testData, testProject, withDays } from '../demo/fixtures'
import type { AppData, BookingRecord } from '../types'
import { defaultMergeChoices, mergeProjects, planMerge, preferredProject } from './mergeProjects'
import { joinSubPositions } from './mergeTargets'

/** Merging an AG / MAG pair into one project. Fictitious data only. */

const AG = 'prj-ag'
const MAG = 'prj-mag'

function record(id: string, items: BookingRecord['items'], projectId: string): BookingRecord {
  return {
    id,
    createdAt: '2025-05-01T10:00:00',
    from: '2025-03-01',
    to: '2025-04-30',
    periodLabel: 'demo',
    lines: [
      {
        projectId,
        name: 'Pump station',
        sendingCostCenter: '4711',
        activityType: '4711',
        receiver: projectId === AG ? 'AG100123' : 'MAG100123',
        hc: items.reduce((s, i) => s + i.hc, 0),
        unit: 'H',
        personnelNo: '1234',
        text: 'x'
      }
    ],
    items
  }
}

function pairData(): AppData {
  const data = testData('2025-06-30', [2025])
  data.projects.projects = [
    testProject(AG, {
      name: 'Pump station (old)',
      code: 'AG100123',
      categoryId: CATEGORY_IDS.offer,
      status: 'archived',
      pinned: true,
      color: '#123456',
      notes: 'old note',
      createdAt: '2024-01-01T08:00:00.000Z'
    }),
    testProject(MAG, {
      name: 'Pump station',
      code: 'MAG100123',
      categoryId: CATEGORY_IDS.offer,
      notes: 'new note'
    }),
    testProject('prj-other', { code: 'AB1' })
  ]
  withDays(data, [
    dayEntry('2025-03-10', [], { allocations: [{ projectId: AG, hc: 300, note: 'a' }] }),
    dayEntry('2025-04-14', [], {
      allocations: [
        { projectId: MAG, hc: 400, note: 'b' },
        { projectId: 'prj-other', hc: 100 },
        { projectId: AG, hc: 150, note: 'c' }
      ]
    })
  ])
  data.weekAllocations = {
    '2025-03-03': [{ projectId: AG, hc: 200 }],
    '2025-04-07': [
      { projectId: AG, hc: 50 },
      { projectId: MAG, hc: 75 }
    ]
  }
  data.bookings.records = [
    record('bkg-1', [{ date: '2025-03-10', projectId: AG, hc: 300 }], AG),
    record(
      'bkg-2',
      [
        { date: '2025-04-14', projectId: MAG, hc: 400 },
        { date: '2025-04-14', projectId: AG, hc: 150 }
      ],
      MAG
    )
  ]
  return data
}

describe('merging two projects', () => {
  const data = pairData()
  const [ag, mag] = data.projects.projects
  const plan = planMerge(data, mag, ag)
  const result = mergeProjects(data, plan, defaultMergeChoices(plan))
  const after = result.data

  it('keeps the newer spelling and removes the other project', () => {
    expect(plan.older.id).toBe(AG)
    expect(result.keptId).toBe(MAG)
    expect(after.projects.projects.map((p) => p.id)).toEqual([MAG, 'prj-other'])
  })

  it('adds up day hours on the same day and keeps both notes', () => {
    expect(after.days['2025']['2025-03-10'].allocations).toEqual([{ projectId: MAG, hc: 300, note: 'a' }])
    expect(after.days['2025']['2025-04-14'].allocations).toEqual([
      { projectId: MAG, hc: 550, note: 'b\nc' },
      { projectId: 'prj-other', hc: 100 }
    ])
  })

  it('adds up week-level hours of the same week', () => {
    expect(after.weekAllocations['2025-03-03']).toEqual([{ projectId: MAG, hc: 200 }])
    expect(after.weekAllocations['2025-04-07']).toEqual([{ projectId: MAG, hc: 125 }])
  })

  it('moves the booked state: what was booked for either counts for the kept one', () => {
    const index = bookedIndex(after.bookings)
    expect(bookedHc(index, '2025-03-10', MAG)).toBe(300)
    expect(bookedHc(index, '2025-04-14', MAG)).toBe(550)
    expect(bookedHc(index, '2025-04-14', AG)).toBe(0)
    // One item per date and target in a record; the lines keep the receiver they were copied with.
    expect(after.bookings.records[1].items).toEqual([{ date: '2025-04-14', projectId: MAG, hc: 550 }])
    expect(after.bookings.records[0].lines[0]).toMatchObject({ projectId: MAG, receiver: 'AG100123' })
  })

  it('takes over flags, the earlier creation date and the spellings', () => {
    const kept = after.projects.projects[0]
    expect(kept).toMatchObject({
      name: 'Pump station',
      code: 'MAG100123',
      status: 'active',
      pinned: true,
      createdAt: '2024-01-01T08:00:00.000Z',
      notes: 'new note\nold note',
      spellings: [{ code: 'AG100123' }, { code: 'MAG100123', from: '2025-04' }]
    })
    expect(kept.color).toBeUndefined()
    // The AG project also has hours in April: the change still comes in April.
    expect(plan.spellings.overlap).toEqual(['2025-04'])
    expect(plan.spellings.overlapHc).toBe(200)
  })

  it('takes name, category, colour and note from the project chosen', () => {
    const chosen = mergeProjects(data, plan, {
      name: AG,
      categoryId: AG,
      color: AG,
      notes: AG
    }).data.projects.projects[0]
    expect(chosen).toMatchObject({ id: MAG, name: 'Pump station (old)', color: '#123456', notes: 'old note' })
  })

  it('leaves the data it was given alone', () => {
    expect(pairData()).toEqual(data)
  })

  it('preselects the project used more recently', () => {
    expect(preferredProject(plan).id).toBe(MAG)
    const late = pairData()
    late.weekAllocations['2025-06-02'] = [{ projectId: AG, hc: 10 }]
    expect(preferredProject(planMerge(late, ag, mag)).id).toBe(AG)
  })
})

describe('sub-positions (AF / MAF)', () => {
  it('joins them by ending; an ending only the other has is added', () => {
    const kept = [{ id: 'sub-1', name: 'Design', ending: '.3.00.07' }]
    const other = [
      { id: 'sub-9', name: 'Plant design', ending: '3.00.07' },
      { id: 'sub-1', name: 'Layout', ending: '.3.00.05' }
    ]
    const { subs, subIds } = joinSubPositions(kept, other)
    expect(subs).toEqual([...kept, { id: 'sub-1-m', name: 'Layout', ending: '.3.00.05' }])
    expect([...subIds]).toEqual([
      ['sub-9', 'sub-1'],
      ['sub-1', 'sub-1-m']
    ])
  })

  it('moves hours and booked items to the sub-position with the same ending', () => {
    const data = testData('2025-06-30', [2025])
    data.projects.projects = [
      testProject('prj-af', {
        code: 'AF200456',
        subPositions: [{ id: 'sub-a', name: 'Design', ending: '.3.00.07' }]
      }),
      testProject('prj-maf', {
        code: 'MAF200456',
        subPositions: [{ id: 'sub-b', name: 'Design', ending: '.3.00.07' }]
      })
    ]
    withDays(data, [
      dayEntry('2025-03-10', [], {
        allocations: [
          { projectId: 'prj-af', subPositionId: 'sub-a', hc: 100 },
          { projectId: 'prj-af', hc: 20 }
        ]
      }),
      dayEntry('2025-04-14', [], { allocations: [{ projectId: 'prj-maf', subPositionId: 'sub-b', hc: 50 }] })
    ])
    data.bookings.records = [
      record('bkg-1', [{ date: '2025-03-10', projectId: 'prj-af', subPositionId: 'sub-a', hc: 100 }], 'prj-af')
    ]
    const [af, maf] = data.projects.projects
    const plan = planMerge(data, af, maf)
    const { data: after } = mergeProjects(data, plan, defaultMergeChoices(plan))
    expect(after.projects.projects).toHaveLength(1)
    expect(after.projects.projects[0].subPositions).toEqual([{ id: 'sub-b', name: 'Design', ending: '.3.00.07' }])
    expect(after.days['2025']['2025-03-10'].allocations).toEqual([
      { projectId: 'prj-maf', subPositionId: 'sub-b', hc: 100 },
      { projectId: 'prj-maf', hc: 20 }
    ])
    expect(after.bookings.records[0].items[0]).toEqual({
      date: '2025-03-10',
      projectId: 'prj-maf',
      subPositionId: 'sub-b',
      hc: 100
    })
  })
})
