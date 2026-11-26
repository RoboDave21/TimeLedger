import { describe, expect, it } from 'vitest'
import { bookedIndex } from '@shared/booking'
import { weekSegmentOf } from '@shared/calendar'
import { dayEntry, iv, testData, withDays } from '@shared/demo'
import { computeRange } from '@shared/rules'
import type { DayEntry } from '@shared/types'
import type { DayKind } from './dayKinds'
import { DAY_KIND_TONES, hasKindDot, kindDotColor, offKindTone, wholeDayOffKind } from './kindTones'
import { offWeek, summarizeWeek } from './weekSummary'

const TODAY = '2026-11-13'
const NO_BOOKINGS = bookedIndex({ records: [] })

describe('kind tones', () => {
  it('colours a day by the account that pays it', () => {
    expect(DAY_KIND_TONES.vacation).toBe('vacation')
    expect(DAY_KIND_TONES.flextime).toBe('flextime')
    // Short-time work costs flextime like a flextime day off.
    expect(DAY_KIND_TONES.shortTime).toBe('flextime')
    expect(DAY_KIND_TONES.sick).toBe('health')
    expect(DAY_KIND_TONES.doctor).toBe('health')
    expect(DAY_KIND_TONES.other).toBe('other')
    const work: DayKind[] = ['office', 'homeoffice', 'businessTrip', 'passiveTravel', 'training']
    for (const k of work) expect(DAY_KIND_TONES[k]).toBe('work')
  })

  it('gives time away a dot and kinds of work none', () => {
    expect(hasKindDot('homeoffice')).toBe(false)
    expect(kindDotColor('training')).toBeUndefined()
    expect(kindDotColor('sick')).toBe('var(--color-kind-health-dot)')
    expect(kindDotColor('shortTime')).toBe('var(--color-kind-flextime-dot)')
    expect(offKindTone('holiday')).toBe('holiday')
    expect(offKindTone('vacation')).toBe('vacation')
  })
})

describe('wholeDayOffKind', () => {
  // Mon 21 Dec 2026 - Sun 27 Dec; Fri 25 Dec is a public holiday.
  const week = { from: '2026-12-21', to: '2026-12-27' }
  const kindOf = (entry: DayEntry): DayKind | null => {
    const data = withDays(testData(TODAY), [entry])
    const day = computeRange(data, week, TODAY).find((d) => d.date === entry.date)
    if (!day) throw new Error('no day')
    return wholeDayOffKind(day, entry)
  }

  it('tints whole days off on working days', () => {
    expect(kindOf(dayEntry('2026-12-21', [], { absence: { type: 'vacation' } }))).toBe('vacation')
    expect(kindOf(dayEntry('2026-12-22', [], { absence: { type: 'sick' } }))).toBe('sick')
    expect(kindOf(dayEntry('2026-12-23', [], { absence: { type: 'shortTime' } }))).toBe(
      'shortTime'
    )
    expect(kindOf(dayEntry('2026-12-23', [], { absence: { type: 'otherPaid' } }))).toBe('other')
  })

  it('leaves training, part days, worked days, weekends and holidays untinted', () => {
    expect(kindOf(dayEntry('2026-12-21', [], { absence: { type: 'training' } }))).toBeNull()
    const part = dayEntry('2026-12-21', [iv('08:00', '12:00')], {
      absence: { type: 'vacation', hc: 400 }
    })
    expect(kindOf(part)).toBeNull()
    const conflict = dayEntry('2026-12-21', [iv('08:00', '12:00')], {
      absence: { type: 'vacation' }
    })
    expect(kindOf(conflict)).toBeNull()
    expect(kindOf(dayEntry('2026-12-25', [], { absence: { type: 'vacation' } }))).toBeNull()
    expect(kindOf(dayEntry('2026-12-26', [], { absence: { type: 'vacation' } }))).toBeNull()
  })
})

describe('off weeks and vacation days', () => {
  it('colours an off week by its most frequent kind and counts its days', () => {
    const data = withDays(testData(TODAY), [
      ...['2026-12-21', '2026-12-22', '2026-12-23'].map((d) =>
        dayEntry(d, [], { absence: { type: 'vacation' } })
      ),
      dayEntry('2026-12-24', [], { absence: { type: 'sick' } })
    ])
    const off = offWeek(computeRange(data, { from: '2026-12-21', to: '2026-12-27' }, TODAY))
    expect(off).toEqual({ kinds: ['vacation', 'sick', 'holiday'], main: 'vacation', days: 5 })
  })

  it('counts the whole vacation days of a week with work', () => {
    const mon = '2026-11-09'
    const data = withDays(testData(TODAY), [
      dayEntry(mon, [iv('08:00', '16:00')]),
      dayEntry('2026-11-10', [], { absence: { type: 'vacation' } }),
      dayEntry('2026-11-11', [], { absence: { type: 'vacation' } }),
      dayEntry('2026-11-12', [iv('08:00', '12:00')], { absence: { type: 'vacation', hc: 400 } })
    ])
    const days = computeRange(data, { from: mon, to: '2026-11-15' }, TODAY)
    const entries = days.map((d) => data.days['2026']?.[d.date])
    const s = summarizeWeek(weekSegmentOf(mon), days, entries, [], NO_BOOKINGS)
    expect(s.off).toBeNull()
    expect(s.vacationDays).toBe(2)
  })
})
