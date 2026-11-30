import { describe, expect, it } from 'vitest'
import { dayEntry, iv, testData, withDays } from '@shared/demo/fixtures'
import { computeRange } from '@shared/rules'
import type { AppData, DateRange, IsoDate } from '@shared/types'
import { buildPeriodDays, cellsInOrder, dayMark, type PeriodDays } from './periodDays'

const TODAY = '2026-11-20'

/** November 2026: Mon 2 ... Fri 20 counted, the rest after today. */
function november(data: AppData): PeriodDays {
  const period: DateRange = { from: '2026-11-01', to: '2026-11-30' }
  const days = computeRange(data, { from: period.from, to: TODAY }, TODAY)
  return buildPeriodDays(period, days, TODAY)
}

function markOf(p: PeriodDays, date: IsoDate) {
  return cellsInOrder(p).find((c) => c.date === date)
}

const data = withDays(testData(TODAY), [
  dayEntry('2026-11-02', [iv('08:00', '16:30')]),
  dayEntry('2026-11-03', [], { absence: { type: 'vacation' } }),
  // half a vacation day next to work
  dayEntry('2026-11-04', [iv('08:00', '12:00'), iv('12:00', '16:00', 'vacation')]),
  // a doctor's visit inside a worked day
  dayEntry('2026-11-05', [
    iv('08:00', '10:00'),
    iv('10:00', '11:30', 'paidAbsence'),
    iv('11:30', '16:30')
  ]),
  dayEntry('2026-11-06', [], { absence: { type: 'sick' } }),
  dayEntry('2026-11-09', [], { absence: { type: 'flextime' } }),
  dayEntry('2026-11-10', [], { absence: { type: 'shortTime' } }),
  // 11 Nov: nothing recorded
  dayEntry('2026-11-12', [], { absence: { type: 'training' } })
])

describe('dayMark and buildPeriodDays', () => {
  const p = november(data)

  it('marks each kind of day', () => {
    expect(markOf(p, '2026-11-02')).toMatchObject({ mark: 'worked' })
    expect(markOf(p, '2026-11-02')?.part).toBeUndefined()
    expect(markOf(p, '2026-11-03')).toMatchObject({ mark: 'vacation' })
    expect(markOf(p, '2026-11-04')).toMatchObject({ mark: 'worked', part: 'vacation' })
    expect(markOf(p, '2026-11-05')).toMatchObject({ mark: 'worked', part: 'doctor', awayHc: 150 })
    expect(markOf(p, '2026-11-06')).toMatchObject({ mark: 'sick' })
    expect(markOf(p, '2026-11-09')).toMatchObject({ mark: 'flextime' })
    expect(markOf(p, '2026-11-10')).toMatchObject({ mark: 'shortTime' })
    expect(markOf(p, '2026-11-11')).toMatchObject({ mark: 'noData' })
    // A whole day of training is work.
    expect(markOf(p, '2026-11-12')).toMatchObject({ mark: 'worked' })
    expect(markOf(p, '2026-11-23')).toMatchObject({ mark: 'future' })
  })

  it('shows Monday to Friday only, and nothing outside the period', () => {
    expect(p.rows).toEqual([0, 1, 2, 3, 4])
    // Sunday 1 Nov is not shown; the first week has no cell before 2 Nov.
    expect(p.weeks[0].monday).toBe('2026-10-26')
    expect(p.weeks[0].cells.every((c) => c === null)).toBe(true)
    expect(cellsInOrder(p)[0].date).toBe('2026-11-02')
    expect(cellsInOrder(p).at(-1)?.date).toBe('2026-11-30')
  })

  it('counts whole days and parts of worked days per kind', () => {
    expect(p.counts).toMatchObject({
      vacation: 2,
      doctor: 1,
      sick: 1,
      flextime: 1,
      shortTime: 1,
      // 11, 13 and 16 - 20 Nov have nothing recorded
      noData: 7,
      holiday: 0
    })
  })

  it('lays out a month in one row and a year in week columns', () => {
    expect(p.layout).toBe('row')
    const year = buildPeriodDays(
      { from: '2026-01-01', to: '2026-12-31' },
      computeRange(data, { from: '2026-01-01', to: TODAY }, TODAY),
      TODAY
    )
    expect(year.layout).toBe('grid')
    expect(year.weeks).toHaveLength(53)
    // Each month is named once, on the week of its first shown day.
    expect(year.weeks.filter((w) => w.month).map((w) => w.month)).toEqual([
      1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12
    ])
    // New Year's Day (Thursday) is a holiday, Epiphany (Tuesday 6 Jan) too.
    expect(cellsInOrder(year)[0]).toMatchObject({ date: '2026-01-01', mark: 'holiday' })
    expect(year.counts.holiday).toBeGreaterThanOrEqual(2)
  })

  it('adds a weekend row only when the period has a worked or scheduled day on it', () => {
    const withSaturday = withDays(testData(TODAY), [dayEntry('2026-11-07', [iv('08:00', '12:00')])])
    const p2 = november(withSaturday)
    expect(p2.rows).toEqual([0, 1, 2, 3, 4, 5])
    expect(markOf(p2, '2026-11-07')).toMatchObject({ mark: 'worked' })
  })
})

describe('dayMark', () => {
  it('a worked holiday counts as worked', () => {
    const d = withDays(testData(TODAY), [dayEntry('2026-01-06', [iv('08:00', '12:00')])])
    const [day] = computeRange(d, { from: '2026-01-06', to: '2026-01-06' }, TODAY)
    expect(dayMark(day).mark).toBe('worked')
  })
})

describe('places of work', () => {
  const places = withDays(testData(TODAY), [
    dayEntry('2026-11-02', [iv('08:00', '16:30')]),
    dayEntry('2026-11-03', [iv('08:00', '12:00'), iv('12:00', '16:30', 'homeoffice')]),
    dayEntry('2026-11-04', [iv('08:00', '16:30', 'businessTrip')]),
    // passive travel is a business trip; home office in part on the same day
    dayEntry('2026-11-05', [
      iv('07:00', '09:00', 'passiveTravel'),
      iv('09:00', '15:00', 'homeoffice')
    ]),
    // half a vacation day at home: the part and the place
    dayEntry('2026-11-06', [iv('08:00', '12:00', 'homeoffice'), iv('12:00', '16:00', 'vacation')]),
    // a whole day at home, and a day at home plus a training
    dayEntry('2026-11-09', [
      iv('08:00', '12:00', 'homeoffice'),
      iv('12:30', '16:30', 'homeoffice')
    ]),
    dayEntry('2026-11-10', [iv('08:00', '12:00', 'homeoffice'), iv('12:30', '16:30', 'training')])
  ])
  const p = november(places)

  it('gives a worked day its place, a business trip wins over home office', () => {
    expect(markOf(p, '2026-11-02')?.place).toBeUndefined()
    expect(markOf(p, '2026-11-03')).toMatchObject({ mark: 'worked', place: 'homeoffice' })
    expect(markOf(p, '2026-11-04')).toMatchObject({ mark: 'worked', place: 'businessTrip' })
    expect(markOf(p, '2026-11-04')?.alsoHomeOffice).toBeUndefined()
    expect(markOf(p, '2026-11-05')).toMatchObject({
      mark: 'worked',
      place: 'businessTrip',
      alsoHomeOffice: true
    })
    expect(markOf(p, '2026-11-06')).toMatchObject({
      mark: 'worked',
      place: 'homeoffice',
      part: 'vacation'
    })
  })

  it('marks a home-office day with work elsewhere as partial', () => {
    expect(markOf(p, '2026-11-03')?.homeOfficePart).toBe(true)
    expect(markOf(p, '2026-11-10')).toMatchObject({ place: 'homeoffice', homeOfficePart: true })
    expect(markOf(p, '2026-11-09')?.homeOfficePart).toBeUndefined()
    // the work of a half vacation day was all at home
    expect(markOf(p, '2026-11-06')?.homeOfficePart).toBeUndefined()
    // a business trip wins; the trip day is not a partial home-office square
    expect(markOf(p, '2026-11-05')?.homeOfficePart).toBeUndefined()
  })

  it('counts the worked squares by place, partial home-office days as home office', () => {
    expect(p.counts).toMatchObject({
      office: 1,
      homeoffice: 4,
      homeofficePart: 2,
      businessTrip: 2,
      vacation: 1
    })
  })
})
