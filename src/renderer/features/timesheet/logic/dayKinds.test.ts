import { describe, expect, it } from 'vitest'
import { dayEntry, iv } from '@shared/demo'
import { NO_ABSENCE } from '@shared/rules'
import {
  absenceLabel,
  absenceLines,
  dayBadges,
  dayKindLabel,
  intervalKindOptions,
  moreDayChoices,
  OFFERED_WORK_KINDS,
  isWorkInterval,
  shownIntervalKind,
  workKindOf,
  type DayKind
} from './dayKinds'
import { DAY_KIND_TONES } from './kindTones'

const D = '2026-11-10'

describe('day kind labels', () => {
  it('uses the names of the owner: work first, then time away', () => {
    expect(intervalKindOptions('en').map((o) => o.label)).toEqual([
      'Office',
      'Home office',
      'Business trip',
      'Flextime off',
      'Vacation',
      "Doctor's visit",
      'Sick'
    ])
    expect(absenceLabel('en', 'vacation')).toBe('Vacation')
    expect(absenceLabel('en', 'otherPaid')).toBe('Other absence')
    expect(absenceLabel('en', 'shortTime')).toBe('Short-time work')
    // A line between work and time away (before Flextime off).
    expect(
      intervalKindOptions('en')
        .filter((o) => o.separatorBefore)
        .map((o) => o.value)
    ).toEqual(['flextime'])
  })

  it('offers training no longer, but lists it while it is the current kind', () => {
    expect(intervalKindOptions('en', 'office').map((o) => o.value)).not.toContain('training')
    expect(intervalKindOptions('en', 'training').map((o) => o.value)).toEqual([
      'office',
      'homeoffice',
      'businessTrip',
      'training',
      'flextime',
      'vacation',
      'paidAbsence',
      'sick'
    ])
    expect(moreDayChoices('worked')).toEqual(['shortTime'])
    expect(moreDayChoices('vacation')).toEqual(['shortTime'])
    expect(moreDayChoices('training')).toEqual(['training', 'shortTime'])
    expect(OFFERED_WORK_KINDS).not.toContain('training')
  })

  it('has the German names of the glossary', () => {
    expect(intervalKindOptions('de').map((o) => o.label)).toEqual([
      'Büro',
      'Homeoffice',
      'Dienstreise',
      'Zeitausgleich',
      'Urlaub',
      'Arztbesuch',
      'Krank'
    ])
    expect(absenceLabel('de', 'sick')).toBe('Krank')
    expect(absenceLabel('de', 'shortTime')).toBe('Kurzarbeit')
    expect(absenceLabel('de', 'training')).toBe('Schulung')
    expect(dayKindLabel('de', 'other')).toBe('Sonstige Abwesenheit')
  })

  it('has a name for every kind', () => {
    const kinds = Object.keys(DAY_KIND_TONES) as DayKind[]
    expect(kinds).toHaveLength(10)
    for (const k of kinds) expect(dayKindLabel('en', k)).not.toBe(`days.${k}`)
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

  it('names vacation and sick intervals like the absence of that kind', () => {
    const entry = dayEntry(D, [
      iv('08:00', '12:00'),
      iv('12:00', '14:00', 'vacation'),
      iv('14:00', '16:00', 'sick')
    ])
    expect(dayBadges(entry)).toEqual(['vacation', 'sick'])
  })

  it('names business trip and training intervals and a whole day of training', () => {
    const trip = dayEntry(D, [
      iv('06:50', '07:55', 'passiveTravel'),
      iv('08:00', '12:00', 'businessTrip'),
      iv('12:30', '15:00', 'training')
    ])
    // Passive travel time shows as a business trip (one badge).
    expect(dayBadges(trip)).toEqual(['businessTrip', 'training'])
    expect(dayBadges(dayEntry(D, [iv('06:50', '07:55', 'passiveTravel')]))).toEqual([
      'businessTrip'
    ])
    expect(dayBadges(dayEntry(D, [], { absence: { type: 'training' } }))).toEqual(['training'])
    expect(dayBadges(dayEntry(D, [], { absence: { type: 'shortTime' } }))).toEqual(['shortTime'])
  })

  it('shows old "other paid" data as Other absence', () => {
    expect(dayBadges(dayEntry(D, [], { absence: { type: 'otherPaid' } }))).toEqual(['other'])
  })
})

describe('absenceLines', () => {
  it('lists the four kinds and Other only when present', () => {
    const lines = absenceLines('en', { ...NO_ABSENCE, vacation: 800, doctor: 150 })
    expect(lines.map((l) => [l.label, l.hc])).toEqual([
      ['Vacation', 800],
      ["Doctor's visit", 150],
      ['Flextime off', 0],
      ['Sick', 0]
    ])
    expect(absenceLines('en', { ...NO_ABSENCE, other: 100 }).at(-1)).toMatchObject({
      label: 'Other'
    })
    expect(absenceLines('de', { ...NO_ABSENCE, shortTime: 850 }).at(-1)).toMatchObject({
      kind: 'shortTime',
      label: 'Kurzarbeit',
      hc: 850
    })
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
    // Passive travel time counts as a business trip.
    expect(
      workKindOf(
        dayEntry(D, [iv('06:50', '07:55', 'passiveTravel'), iv('08:00', '12:00', 'businessTrip')])
      )
    ).toBe('businessTrip')
    expect(workKindOf(dayEntry(D, [iv('06:50', '07:55', 'passiveTravel')]))).toBe('businessTrip')
  })
})

describe('passive travel time', () => {
  it('is never offered, shows as a business trip and is switched with the work', () => {
    expect(intervalKindOptions('en').map((o) => o.value)).not.toContain('passiveTravel')
    expect(shownIntervalKind('passiveTravel')).toBe('businessTrip')
    expect(shownIntervalKind('homeoffice')).toBe('homeoffice')
    expect(dayKindLabel('de', 'businessTrip')).toBe('Dienstreise')
    expect(isWorkInterval('passiveTravel')).toBe(true)
    expect(isWorkInterval('vacation')).toBe(false)
  })
})
