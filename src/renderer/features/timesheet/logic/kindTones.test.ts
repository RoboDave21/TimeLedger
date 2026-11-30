import { describe, expect, it } from 'vitest'
import { bookedIndex } from '@shared/booking'
import { weekSegmentOf } from '@shared/calendar'
import { dayEntry, iv, testData, withDays } from '@shared/demo'
import { computeRange } from '@shared/rules'
import type { DayEntry } from '@shared/types'
import type { DayKind } from './dayKinds'
import { DAY_KIND_TONES, kindMark, offKindTone, wholeDayOffKind } from './kindTones'
import { offWeek, summarizeWeek } from './weekSummary'

const TODAY = '2026-11-13'
const NO_BOOKINGS = bookedIndex({ records: [] })

describe('kind tones', () => {
  it('colours a day by the account that pays it', () => {
    expect(DAY_KIND_TONES.vacation).toBe('vacation')
    expect(DAY_KIND_TONES.flextime).toBe('flextime')
    // Its own olive, no longer the flextime violet.
    expect(DAY_KIND_TONES.shortTime).toBe('shortTime')
    expect(DAY_KIND_TONES.sick).toBe('health')
    expect(DAY_KIND_TONES.doctor).toBe('health')
    expect(DAY_KIND_TONES.other).toBe('other')
  })

  it('keeps office and training neutral and gives the places of work their own tone', () => {
    expect(DAY_KIND_TONES.office).toBe('work')
    expect(DAY_KIND_TONES.training).toBe('work')
    expect(DAY_KIND_TONES.homeoffice).toBe('homeoffice')
    expect(DAY_KIND_TONES.businessTrip).toBe('businessTrip')
  })

  it('gives time away a plain dot and the places of work a fill with an edge', () => {
    expect(kindMark('sick')).toEqual({ dot: 'var(--color-kind-health-dot)' })
    expect(kindMark('shortTime')).toEqual({ dot: 'var(--color-kind-shortTime-dot)' })
    expect(kindMark('office')).toEqual({
      dot: 'var(--color-kind-worked-mark)',
      dotEdge: 'var(--color-kind-worked-edge)'
    })
    expect(kindMark('training')).toEqual(kindMark('office'))
    expect(kindMark('homeoffice')).toEqual({
      dot: 'var(--color-kind-homeoffice-dot)',
      dotEdge: 'var(--color-kind-homeoffice-edge)'
    })
    expect(kindMark('businessTrip')).toEqual({
      dot: 'var(--color-kind-businessTrip-mark)',
      dotEdge: 'var(--color-kind-businessTrip-dot)'
    })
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
    expect(kindOf(dayEntry('2026-12-23', [], { absence: { type: 'shortTime' } }))).toBe('shortTime')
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
