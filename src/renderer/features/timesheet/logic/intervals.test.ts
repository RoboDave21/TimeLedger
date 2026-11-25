import { describe, expect, it } from 'vitest'
import { dayEntry, iv } from '@shared/demo'
import type { DayEntry } from '@shared/types'
import {
  DEFAULT_START,
  intervalProblems,
  intervalsText,
  newInterval,
  previousDayWithTimes
} from './intervals'

describe('newInterval', () => {
  it('starts at 07:30 on an empty day', () => {
    expect(newInterval([])).toEqual({ start: DEFAULT_START, end: null, kind: 'office' })
  })
  it('starts at the previous end and keeps home office', () => {
    expect(newInterval([iv('07:00', '11:30', 'homeoffice')])).toEqual({
      start: 690,
      end: null,
      kind: 'homeoffice'
    })
    expect(newInterval([iv('07:00', '11:30', 'paidAbsence')]).kind).toBe('office')
    // A business trip goes on after passive travel time; training stays training.
    expect(newInterval([iv('06:50', '07:55', 'passiveTravel')]).kind).toBe('businessTrip')
    expect(newInterval([iv('08:00', '12:00', 'businessTrip')]).kind).toBe('businessTrip')
    expect(newInterval([iv('08:00', '12:00', 'training')]).kind).toBe('training')
    // open previous interval: start where it started
    expect(newInterval([iv('07:00', null)]).start).toBe(420)
  })
})

describe('intervalProblems', () => {
  it('reports open, reversed and overlapping intervals', () => {
    expect(
      intervalProblems('en', [
        iv('07:00', '12:00'),
        iv('11:00', '15:00'),
        iv('16:00', null),
        iv('18:00', '17:00')
      ])
    ).toEqual([
      ['Overlaps 11:00-15:00'],
      ['Overlaps 07:00-12:00'],
      ['No end time yet'],
      ['Ends before it starts']
    ])
    expect(intervalProblems('en', [iv('07:00', '12:00'), iv('12:00', '15:00')])).toEqual([[], []])
  })
})

describe('previousDayWithTimes', () => {
  const days: Record<string, DayEntry> = {
    '2026-11-10': dayEntry('2026-11-10', [iv('07:00', '15:00')]),
    '2026-11-12': dayEntry('2026-11-12', [], { note: 'only a note' })
  }
  it('finds the latest earlier day with intervals', () => {
    expect(previousDayWithTimes('2026-11-13', (d) => days[d])?.date).toBe('2026-11-10')
    expect(previousDayWithTimes('2026-11-10', (d) => days[d])).toBeUndefined()
  })
})

describe('intervalsText', () => {
  it('joins intervals compactly', () => {
    expect(intervalsText([iv('07:10', '11:42'), iv('12:07', null)])).toBe('07:10-11:42 / 12:07-...')
  })
})
