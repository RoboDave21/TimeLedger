import { describe, expect, it } from 'vitest'
import {
  columnForWeekday,
  focusDateForNewRow,
  gridTarget,
  weekColumnKey,
  type GridWeek
} from './gridNav'

const w1: GridWeek = {
  monday: '2026-11-02',
  rows: ['a', 'b'],
  days: ['2026-11-02', '2026-11-03', '2026-11-04', '2026-11-05', '2026-11-06']
}
const empty: GridWeek = { monday: '2026-11-09', rows: [], days: ['2026-11-09'] }
const w3: GridWeek = {
  monday: '2026-11-16',
  rows: ['c', 'b', 'd'],
  days: ['2026-11-16', '2026-11-17', '2026-11-18', '2026-11-19', '2026-11-20', '2026-11-21']
}
const weeks = [w1, empty, w3]

describe('gridTarget', () => {
  it('moves within a week', () => {
    const from = { date: '2026-11-03', projectId: 'a' }
    expect(gridTarget(weeks, from, 'down')).toEqual({ date: '2026-11-03', projectId: 'b' })
    expect(gridTarget(weeks, from, 'right')).toEqual({ date: '2026-11-04', projectId: 'a' })
    expect(gridTarget(weeks, from, 'left')).toEqual({ date: '2026-11-02', projectId: 'a' })
    expect(gridTarget(weeks, from, 'next')).toEqual({ date: '2026-11-04', projectId: 'a' })
  })

  it('goes down into the next week with rows, keeping the weekday', () => {
    expect(gridTarget(weeks, { date: '2026-11-03', projectId: 'b' }, 'down')).toEqual({
      date: '2026-11-17',
      projectId: 'c'
    })
    expect(gridTarget(weeks, { date: '2026-11-19', projectId: 'c' }, 'up')).toEqual({
      date: '2026-11-05',
      projectId: 'b'
    })
  })

  it('crosses into the neighbouring week sideways, staying on the same project', () => {
    expect(gridTarget(weeks, { date: '2026-11-06', projectId: 'b' }, 'right')).toEqual({
      date: '2026-11-16',
      projectId: 'b'
    })
    // 'd' is not in week 1: the row index is clamped
    expect(gridTarget(weeks, { date: '2026-11-16', projectId: 'd' }, 'left')).toEqual({
      date: '2026-11-06',
      projectId: 'b'
    })
  })

  it('wraps rows with Tab and Shift+Tab', () => {
    expect(gridTarget(weeks, { date: '2026-11-06', projectId: 'a' }, 'next')).toEqual({
      date: '2026-11-02',
      projectId: 'b'
    })
    expect(gridTarget(weeks, { date: '2026-11-06', projectId: 'b' }, 'next')).toEqual({
      date: '2026-11-16',
      projectId: 'c'
    })
    expect(gridTarget(weeks, { date: '2026-11-16', projectId: 'c' }, 'prev')).toEqual({
      date: '2026-11-06',
      projectId: 'b'
    })
    expect(gridTarget(weeks, { date: '2026-11-17', projectId: 'b' }, 'prev')).toEqual({
      date: '2026-11-16',
      projectId: 'b'
    })
  })

  it('returns null at the outer edges and for unknown cells', () => {
    expect(gridTarget(weeks, { date: '2026-11-02', projectId: 'a' }, 'up')).toBeNull()
    expect(gridTarget(weeks, { date: '2026-11-21', projectId: 'd' }, 'next')).toBeNull()
    expect(gridTarget(weeks, { date: '2026-11-02', projectId: 'zz' }, 'down')).toBeNull()
    expect(gridTarget(weeks, { date: '2027-01-01', projectId: 'a' }, 'down')).toBeNull()
  })
})

describe('columnForWeekday', () => {
  it('finds the same weekday or the closest one', () => {
    expect(columnForWeekday(w1.days, 2)).toBe(2)
    expect(columnForWeekday(w1.days, 6)).toBe(4) // Sunday -> Friday
    expect(columnForWeekday(w3.days, 5)).toBe(5)
  })
})

describe('focusDateForNewRow', () => {
  const days = [
    { date: '2026-11-09', unassignedHc: 0 },
    { date: '2026-11-10', unassignedHc: 120 },
    { date: '2026-11-11', unassignedHc: 0 }
  ]
  it('prefers today, then the first day with open hours, then the first day', () => {
    expect(focusDateForNewRow(days, '2026-11-11')).toBe('2026-11-11')
    expect(focusDateForNewRow(days, '2026-12-01')).toBe('2026-11-10')
    expect(focusDateForNewRow([days[0]], '2026-12-01')).toBe('2026-11-09')
    expect(focusDateForNewRow([], '2026-12-01')).toBeUndefined()
  })
})

describe('the "Whole week" column', () => {
  const k1 = weekColumnKey('2026-11-02')
  const k2 = weekColumnKey('2026-11-09')
  const a: GridWeek = {
    monday: '2026-11-02',
    rows: ['a', 'b'],
    days: ['2026-11-05', '2026-11-06', k1]
  }
  const b: GridWeek = { monday: '2026-11-09', rows: ['c'], days: ['2026-11-09', '2026-11-10', k2] }

  it('follows Friday with Tab and arrows, and wraps to the next row after it', () => {
    expect(gridTarget([a, b], { date: '2026-11-06', projectId: 'a' }, 'next')).toEqual({
      date: k1,
      projectId: 'a'
    })
    expect(gridTarget([a, b], { date: '2026-11-06', projectId: 'a' }, 'right')?.date).toBe(k1)
    expect(gridTarget([a, b], { date: k1, projectId: 'a' }, 'next')).toEqual({
      date: '2026-11-05',
      projectId: 'b'
    })
  })

  it('goes down to the week column of the next week', () => {
    expect(gridTarget([a, b], { date: k1, projectId: 'a' }, 'down')).toEqual({
      date: k1,
      projectId: 'b'
    })
    expect(gridTarget([a, b], { date: k1, projectId: 'b' }, 'down')).toEqual({
      date: k2,
      projectId: 'c'
    })
    expect(gridTarget([a, b], { date: '2026-11-06', projectId: 'b' }, 'down')?.date).toBe(
      '2026-11-10'
    )
  })
})
