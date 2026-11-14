import { describe, expect, it } from 'vitest'
import { weekSegmentOf, weekSegmentsOfMonth } from '@shared/calendar'
import {
  dayName,
  otherHalf,
  monthTitle,
  monthWeeksLabel,
  segmentRangeLabel,
  weekRangeLabel,
  weekTitle
} from './weekLabel'

describe('week labels', () => {
  it('names the week and its working days', () => {
    expect(weekTitle('en', '2026-11-09')).toBe('Week 46')
    expect(weekRangeLabel('en', '2026-10-05')).toBe('5 – 9 Oct')
    expect(weekRangeLabel('en', '2026-09-28')).toBe('28 Sep – 2 Oct')
    expect(weekRangeLabel('en', '2026-10-26', false, true)).toBe('26 Oct – 1 Nov')
    expect(weekRangeLabel('en', '2026-10-05', true)).toBe('5 – 10 Oct')
  })
  it('names the working days of a week segment', () => {
    expect(segmentRangeLabel('en', weekSegmentOf('2026-10-01'))).toBe('1 – 2 Oct')
    expect(segmentRangeLabel('en', weekSegmentOf('2026-10-01'), false, true)).toBe('1 – 4 Oct')
    expect(segmentRangeLabel('en', weekSegmentOf('2026-09-29'))).toBe('28 – 30 Sep')
    // 1 Nov 2026 is a Sunday: a one-day segment.
    expect(segmentRangeLabel('en', weekSegmentOf('2026-11-01'))).toBe('1 Nov')
  })
  it('names the month and its weeks', () => {
    expect(monthTitle('en', 2026, 10)).toBe('October 2026')
    expect(monthWeeksLabel('en', weekSegmentsOfMonth(2026, 10))).toBe('Weeks 40 – 44')
    // 1 Jan 2027 is a Friday of ISO week 53 of 2026.
    expect(monthWeeksLabel('en', weekSegmentsOfMonth(2027, 1))).toBe('Weeks 53 – 4')
    // November 2026: week 44 is only Sunday 1 Nov; when it is hidden it is not named.
    const november = weekSegmentsOfMonth(2026, 11)
    expect(monthWeeksLabel('en', november)).toBe('Weeks 44 – 49')
    expect(monthWeeksLabel('de', november.slice(1))).toBe('KW 45 – 49')
    expect(monthWeeksLabel('en', [])).toBe('')
  })
  it('gives days an accessible name', () => {
    expect(dayName('en', '2026-11-10')).toBe('Tuesday 10 November')
  })
})

describe('otherHalf', () => {
  it('points from the October part of week 40 to its September days', () => {
    expect(otherHalf('en', weekSegmentOf('2026-10-01'))).toEqual({
      from: '2026-09-28',
      label: '28 – 30 Sep in September'
    })
  })

  it('points from the September part to the October days', () => {
    expect(otherHalf('en', weekSegmentOf('2026-09-28'))).toEqual({
      from: '2026-10-01',
      label: '1 – 2 Oct in October'
    })
  })

  it('is null for a whole week and when the other part is only a weekend', () => {
    expect(otherHalf('en', weekSegmentOf('2026-11-10'))).toBeNull()
    // July 2026 ends on a Friday: the August part of week 31 is Sat + Sun.
    expect(otherHalf('en', weekSegmentOf('2026-07-31'))).toBeNull()
  })
})
