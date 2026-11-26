import { describe, expect, it } from 'vitest'
import { bookedKey, type BookedIndex } from '../booking/booked'
import { weekSegmentOf } from '../calendar/monthSegments'
import { dayEntry, testData, testProject, withDays } from '../demo/fixtures'
import type { Allocation, AppData } from '../types'
import { joinNotes, planRowSwap, swapInList } from './rowSwap'

const a = (projectId: string, hc: number, extra: Partial<Allocation> = {}): Allocation => ({
  projectId,
  hc,
  ...extra
})

describe('swapInList', () => {
  it('moves the hours and the note to the new target at the same place', () => {
    const list = [a('x', 200), a('old', 600, { note: 'Review' }), a('y', 100)]
    expect(swapInList(list, 'old', 'new')).toEqual([
      a('x', 200),
      a('new', 600, { note: 'Review' }),
      a('y', 100)
    ])
  })

  it('returns the same list when the old target has no row', () => {
    const list = [a('x', 200)]
    expect(swapInList(list, 'old', 'new')).toBe(list)
    expect(swapInList(list, 'x', 'x')).toBe(list)
  })

  it('merges into an existing row: hours added, both notes kept, at its place', () => {
    const list = [a('new', 150, { note: 'Call' }), a('x', 200), a('old', 600, { note: 'Review' })]
    expect(swapInList(list, 'old', 'new')).toEqual([
      a('new', 750, { note: 'Call\nReview' }),
      a('x', 200)
    ])
  })

  it('swaps to a sub-position and from a sub-position', () => {
    const toSub = swapInList([a('p', 300)], 'p', 'q/s2')
    expect(toSub).toEqual([{ projectId: 'q', subPositionId: 's2', hc: 300 }])
    const back = swapInList(toSub, 'q/s2', 'q/s1')
    expect(back).toEqual([{ projectId: 'q', subPositionId: 's1', hc: 300 }])
  })
})

describe('joinNotes', () => {
  it('keeps one note when the other is empty or equal', () => {
    expect(joinNotes(undefined, 'B')).toBe('B')
    expect(joinNotes('A', ' ')).toBe('A')
    expect(joinNotes('A', 'A')).toBe('A')
    expect(joinNotes('A', 'B')).toBe('A\nB')
    expect(joinNotes()).toBeUndefined()
  })
})

function weekData(): AppData {
  const data = testData('2026-11-26')
  data.projects.projects = [testProject('old'), testProject('new'), testProject('x')]
  withDays(data, [
    dayEntry('2026-11-09', [], { allocations: [a('old', 600, { note: 'Review' })] }),
    dayEntry('2026-11-10', [], { allocations: [a('old', 380), a('new', 100)] }),
    dayEntry('2026-11-11', [], { allocations: [a('x', 450)] }),
    dayEntry('2026-11-12', [], { allocations: [a('old', 920)] })
  ])
  data.weekAllocations['2026-11-09'] = [a('old', 200), a('new', 360)]
  return data
}

describe('planRowSwap', () => {
  const segment = weekSegmentOf('2026-11-09')

  it('names the moved days, the week-level hours, notes and the target hours', () => {
    const plan = planRowSwap(weekData(), segment, 'old', 'new', new Map())
    expect(plan.dates).toEqual(['2026-11-09', '2026-11-10', '2026-11-12'])
    expect(plan.dayHc).toBe(1900)
    expect(plan.weekHc).toBe(200)
    expect(plan.movedHc).toBe(2100)
    expect(plan.hasNotes).toBe(true)
    expect(plan.targetHc).toBe(460)
    expect(plan.bookedHc).toBe(0)
    expect(plan.staysOn).toEqual([])
  })

  it('counts the booked hours of the moved cells only', () => {
    const booked: BookedIndex = new Map([
      [bookedKey('2026-11-09', 'old'), 600],
      [bookedKey('2026-11-11', 'old'), 300], // no hours there any more: not moved
      [bookedKey('2026-11-09', 'old', 'week'), 200],
      [bookedKey('2026-11-10', 'new'), 100]
    ])
    expect(planRowSwap(weekData(), segment, 'old', 'new', booked).bookedHc).toBe(800)
  })

  it('leaves the other month of a split week alone', () => {
    const data = testData('2026-11-26')
    data.projects.projects = [testProject('old'), testProject('new')]
    withDays(data, [
      dayEntry('2026-09-29', [], { allocations: [a('old', 800)] }),
      dayEntry('2026-10-01', [], { allocations: [a('old', 700)] }),
      dayEntry('2026-10-02', [], { allocations: [a('old', 750)] })
    ])
    const october = weekSegmentOf('2026-10-01')
    const plan = planRowSwap(data, october, 'old', 'new', new Map())
    expect(plan.dates).toEqual(['2026-10-01', '2026-10-02'])
    expect(plan.movedHc).toBe(1450)
    expect(plan.staysOn).toEqual(['2026-09-29'])
  })
})
