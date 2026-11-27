import { describe, expect, it } from 'vitest'
import { bookedIndex } from '../booking/booked'
import { dayEntry, testData, testProject, withDays } from '../demo/fixtures'
import { bareHoursOf, withBareHoursMoved } from './bareHours'

/** Hours on a project itself when it gets sub-positions (fictitious data). */

const TODAY = '2026-11-13'

function sample() {
  const data = testData(TODAY)
  data.projects.projects = [
    testProject('af', {
      code: 'AF100500',
      subPositions: [{ id: 's1', ending: '.3.00.07', name: 'Plant' }]
    })
  ]
  withDays(data, [
    dayEntry('2026-11-02', [], {
      allocations: [
        { projectId: 'af', hc: 300, note: 'old' },
        { projectId: 'af', subPositionId: 's1', hc: 100, note: 'new' }
      ]
    }),
    dayEntry('2026-11-03', [], { allocations: [{ projectId: 'af', hc: 200 }] })
  ])
  data.weekAllocations = { '2026-11-02': [{ projectId: 'af', hc: 150 }] }
  return data
}

describe('hours on the project itself', () => {
  it('counts day and week hours without a sub-position', () => {
    const data = sample()
    expect(bareHoursOf(data, 'af', bookedIndex(data.bookings))).toEqual({ hc: 650, bookedHc: 0 })
  })

  it('moves them to a sub-position, added to what it has, notes kept', () => {
    const data = sample()
    const next = withBareHoursMoved(data, 'af', 's1')
    expect(next.days['2026']!['2026-11-02']!.allocations).toEqual([
      { projectId: 'af', subPositionId: 's1', hc: 400, note: 'new\nold' }
    ])
    expect(next.days['2026']!['2026-11-03']!.allocations).toEqual([
      { projectId: 'af', subPositionId: 's1', hc: 200 }
    ])
    expect(next.weekAllocations['2026-11-02']).toEqual([
      { projectId: 'af', subPositionId: 's1', hc: 150 }
    ])
    expect(bareHoursOf(next, 'af', bookedIndex(next.bookings)).hc).toBe(0)
    // Nothing to move: the same data.
    expect(withBareHoursMoved(next, 'af', 's1')).toBe(next)
  })
})
