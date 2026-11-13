import { describe, expect, it } from 'vitest'
import { dayEntry, iv } from '@shared/demo'
import { NO_ABSENCE } from '@shared/rules'
import {
  ABSENCE_LABELS,
  absenceLines,
  dayBadges,
  DAY_KIND_LABELS,
  DAY_KIND_TONES,
  INTERVAL_KIND_OPTIONS,
  workKindOf
} from './dayKinds'

const D = '2026-11-10'

describe('day kind labels', () => {
  it('uses the six names of the owner', () => {
    expect(INTERVAL_KIND_OPTIONS.map((o) => o.label)).toEqual([
      'Office',
      'Home office',
      "Doctor's visit",
      'Flextime off'
    ])
    expect(ABSENCE_LABELS).toEqual({
      vacation: 'Vacation',
      sick: 'Sick',
      flextime: 'Flextime off',
      otherPaid: 'Other absence'
    })
  })

  it('gives every kind one fixed tone', () => {
    expect(DAY_KIND_TONES.vacation).toBe('info')
    expect(DAY_KIND_TONES.flextime).toBe('flextime')
    expect(Object.keys(DAY_KIND_TONES).sort()).toEqual(Object.keys(DAY_KIND_LABELS).sort())
  })
})

describe('dayBadges', () => {
  it('shows nothing for a plain office day or a day without data', () => {
    expect(dayBadges(undefined)).toEqual([])
    expect(dayBadges(dayEntry(D, [iv('08:00', '12:00'), iv('12:30', '17:00')]))).toEqual([])
  })

  it('lists home office, absences, flextime and doctor in a fixed order', () => {
    const entry = dayEntry(
      D,
      [iv('08:00', '10:00', 'paidAbsence'), iv('10:00', '14:00', 'homeoffice')],
      { absence: { type: 'vacation', hc: 400 } }
    )
    expect(dayBadges(entry)).toEqual(['homeoffice', 'vacation', 'doctor'])
  })

  it('names a flextime day and flextime intervals once', () => {
    const entry = dayEntry(D, [iv('14:00', '16:00', 'flextime')], { absence: { type: 'flextime' } })
    expect(dayBadges(entry)).toEqual(['flextime'])
  })

  it('shows old "other paid" data as Other absence', () => {
    expect(dayBadges(dayEntry(D, [], { absence: { type: 'otherPaid' } }))).toEqual(['other'])
  })
})

describe('absenceLines', () => {
  it('lists the four kinds and Other only when present', () => {
    const lines = absenceLines({ ...NO_ABSENCE, vacation: 800, doctor: 150 })
    expect(lines.map((l) => [l.label, l.hc])).toEqual([
      ['Vacation', 800],
      ["Doctor's visit", 150],
      ['Flextime off', 0],
      ['Sick', 0]
    ])
    expect(absenceLines({ ...NO_ABSENCE, other: 100 }).at(-1)).toMatchObject({ label: 'Other' })
  })
})

describe('workKindOf', () => {
  it('is the common kind of the work intervals, ignoring absences', () => {
    expect(workKindOf(undefined)).toBeNull()
    expect(workKindOf(dayEntry(D, [iv('08:00', '12:00', 'homeoffice')]))).toBe('homeoffice')
    expect(
      workKindOf(dayEntry(D, [iv('08:00', '09:00', 'paidAbsence'), iv('09:00', '12:00')]))
    ).toBe('office')
    expect(
      workKindOf(dayEntry(D, [iv('08:00', '09:00', 'homeoffice'), iv('09:00', '12:00')]))
    ).toBeNull()
  })
})
