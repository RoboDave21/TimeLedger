import { beforeEach, describe, expect, it } from 'vitest'
import { undo, useHistoryStore } from '../history'
import { getData } from '../store'
import { setupStore } from '../testSetup'
import { applyMonthSpread } from './monthSpreadActions'

// November 2026: segments start on 2 Nov, 9 Nov, 16 Nov, ...
describe('applyMonthSpread', () => {
  beforeEach(() =>
    setupStore((data) => {
      data.weekAllocations = {
        '2026-11-02': [
          { projectId: 'prj-a', hc: 100, note: 'Kick-off' },
          { projectId: 'prj-b', hc: 50 }
        ],
        '2026-11-09': [{ projectId: 'prj-a', hc: 200 }]
      }
    })
  )

  it('sets several weeks as one undo step, keeping notes and order', () => {
    const before = getData()
    const steps = useHistoryStore.getState().past.length
    const changed = applyMonthSpread('prj-a', [
      { start: '2026-11-02', fromHc: 100, toHc: 150 },
      { start: '2026-11-09', fromHc: 200, toHc: 0 },
      { start: '2026-11-16', fromHc: 0, toHc: 75 }
    ])
    expect(changed).toBe(true)
    const week = getData().weekAllocations
    expect(week['2026-11-02']).toEqual([
      { projectId: 'prj-a', hc: 150, note: 'Kick-off' },
      { projectId: 'prj-b', hc: 50 }
    ])
    expect(week['2026-11-09']).toBeUndefined()
    expect(week['2026-11-16']).toEqual([{ projectId: 'prj-a', hc: 75 }])
    expect(useHistoryStore.getState().past.length).toBe(steps + 1)
    expect(useHistoryStore.getState().past.at(-1)?.label).toBe('spreadMonthHours')
    undo()
    expect(getData()).toBe(before)
  })

  it('refuses a date that is not a segment start', () => {
    expect(() =>
      applyMonthSpread('prj-a', [{ start: '2026-11-03', fromHc: 0, toHc: 10 }])
    ).toThrow()
  })
})
