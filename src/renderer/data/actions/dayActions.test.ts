import { beforeEach, describe, expect, it } from 'vitest'
import { iv } from '@shared/demo'
import { getDayEntry } from '@shared/rules'
import { undo, useHistoryStore } from '../history'
import { getData } from '../store'
import { setupStore } from '../testSetup'
import {
  clearAllocations,
  fillRemaining,
  setAllocation,
  setAllocationNote
} from './allocationActions'
import {
  applyDayEntries,
  setAbsence,
  setAbsenceRange,
  setWholeDayAbsence,
  setDayNote,
  setIntervals,
  setWorkedOverride,
  updateDay
} from './dayActions'

const DAY = '2026-11-10' // Tuesday, target 8.5 h
const entry = (date = DAY) => getDayEntry(getData(), date)

describe('day actions', () => {
  beforeEach(() => {
    setupStore()
  })

  it('stores intervals sorted and keeps untouched years/docs by identity', () => {
    const before = getData()
    setIntervals(DAY, [iv('13:00', '16:00'), iv('08:00', '12:00')])
    const after = getData()
    expect(entry()?.intervals.map((i) => i.start)).toEqual([480, 780])
    expect(after.settings).toBe(before.settings)
    expect(after.projects).toBe(before.projects)
  })

  it('is a no-op when nothing changes', () => {
    setIntervals(DAY, [iv('08:00', '12:00')])
    const data = getData()
    expect(setIntervals(DAY, [iv('08:00', '12:00')])).toBe(false)
    expect(getData()).toBe(data)
    expect(updateDay(DAY, (e) => e)).toBe(false)
    expect(setDayNote('2026-11-11', '')).toBe(false)
  })

  it('removes a day that becomes empty, and the year with it', () => {
    setDayNote(DAY, 'hello')
    expect(entry()?.note).toBe('hello')
    setDayNote(DAY, '  ')
    expect(entry()).toBeUndefined()
    expect(getData().days['2026']).toBeUndefined()
  })

  it('rejects invalid input', () => {
    expect(() => setIntervals('2026-02-30', [])).toThrow()
    expect(() => setIntervals(DAY, [iv('12:00', '08:00')])).toThrow()
    expect(() => setWorkedOverride(DAY, 1.5)).toThrow()
  })

  it('sets absence and override', () => {
    setAbsence(DAY, { type: 'vacation' })
    setWorkedOverride(DAY, 400)
    expect(entry()).toMatchObject({ absence: { type: 'vacation' }, workedOverrideHc: 400 })
    setAbsence(DAY, undefined)
    setWorkedOverride(DAY, undefined)
    expect(entry()).toBeUndefined()
  })

  it('setAbsenceRange skips weekends and holidays and is one undo step', () => {
    // 2026-12-07..13: Tue 8th is a public holiday, 12th/13th weekend
    const plan = setAbsenceRange({ from: '2026-12-07', to: '2026-12-13' }, 'vacation')
    expect(plan.days).toHaveLength(4)
    const dates = Object.keys(getData().days['2026']).sort()
    expect(dates).toEqual(['2026-12-07', '2026-12-09', '2026-12-10', '2026-12-11'])
    expect(useHistoryStore.getState().past).toHaveLength(1)
    expect(useHistoryStore.getState().past[0].label).toBe('setAbsenceRange')
  })

  it('setAbsenceRange skips days with clock times or project hours and changes nothing there', () => {
    setIntervals('2026-12-09', [iv('08:00', '10:00')])
    setAllocation('2026-12-10', 'prj-a', 150)
    setAbsence('2026-12-11', { type: 'sick' })
    const plan = setAbsenceRange({ from: '2026-12-09', to: '2026-12-11' }, 'vacation')
    expect(plan.skipped).toEqual(['2026-12-09', '2026-12-10'])
    expect(plan.replaced).toEqual(['2026-12-11'])
    expect(entry('2026-12-09')?.absence).toBeUndefined()
    expect(entry('2026-12-10')?.absence).toBeUndefined()
    expect(entry('2026-12-11')?.absence).toEqual({ type: 'vacation' })
    undo()
    expect(entry('2026-12-11')?.absence).toEqual({ type: 'sick' })
  })

  it('setAbsenceRange on a weekend only does nothing', () => {
    expect(setAbsenceRange({ from: '2026-12-12', to: '2026-12-13' }, 'sick').days).toEqual([])
    expect(useHistoryStore.getState().past).toHaveLength(0)
  })

  it('setWholeDayAbsence removes times, project hours and the override in one undo step', () => {
    setIntervals(DAY, [iv('08:00', '12:00')])
    setAllocation(DAY, 'prj-a', 200)
    setWorkedOverride(DAY, 500)
    setDayNote(DAY, 'keep me')
    const before = entry()
    expect(setWholeDayAbsence(DAY, 'vacation')).toBe(true)
    expect(entry()).toEqual({
      date: DAY,
      intervals: [],
      allocations: [],
      absence: { type: 'vacation' },
      note: 'keep me'
    })
    expect(useHistoryStore.getState().past.at(-1)?.label).toBe('wholeDayAbsence')
    undo()
    expect(entry()).toEqual(before)
  })

  it('allocations: set, merge duplicates, note, remove', () => {
    updateDay(DAY, (e) => ({
      ...e,
      allocations: [
        { projectId: 'prj-a', hc: 100, note: 'n' },
        { projectId: 'prj-b', hc: 200 },
        { projectId: 'prj-a', hc: 50 }
      ]
    }))
    setAllocation(DAY, 'prj-a', 300)
    expect(entry()?.allocations).toEqual([
      { projectId: 'prj-a', hc: 300, note: 'n' },
      { projectId: 'prj-b', hc: 200 }
    ])
    setAllocationNote(DAY, 'prj-b', 'meeting')
    expect(entry()?.allocations[1]).toEqual({ projectId: 'prj-b', hc: 200, note: 'meeting' })
    setAllocation(DAY, 'prj-a', 0)
    expect(entry()?.allocations).toEqual([{ projectId: 'prj-b', hc: 200, note: 'meeting' }])
    expect(() => setAllocation(DAY, 'prj-unknown', 100)).toThrow()
    clearAllocations(DAY)
    expect(entry()).toBeUndefined()
  })

  it('fillRemaining adds the unassigned hours and returns them', () => {
    setIntervals(DAY, [iv('08:00', '12:00'), iv('12:30', '17:00')]) // 8.5 h
    setAllocation(DAY, 'prj-b', 300)
    expect(fillRemaining(DAY, 'prj-a')).toBe(550)
    expect(fillRemaining(DAY, 'prj-a')).toBe(0)
    expect(entry()?.allocations).toEqual([
      { projectId: 'prj-b', hc: 300 },
      { projectId: 'prj-a', hc: 550 }
    ])
  })

  it('applyDayEntries replaces days across years in one step', () => {
    setDayNote('2026-01-05', 'old')
    applyDayEntries(
      [
        { date: '2025-12-30', intervals: [iv('09:00', '10:00')], allocations: [] },
        { date: '2026-01-05', intervals: [], allocations: [] }
      ],
      'importDays'
    )
    expect(Object.keys(getData().days)).toEqual(['2025'])
    expect(useHistoryStore.getState().past).toHaveLength(2)
  })
})
