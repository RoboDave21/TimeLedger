import { describe, expect, it } from 'vitest'
import { dayEntry, iv, testData, withDays } from '../demo/fixtures'
import { getDayEntry } from './context'
import { flextimeBalance, flextimeSeries } from './flextime'
import { computeRange } from './range'
import { vacationSummary } from './vacation'

const TODAY = '2026-11-20'

function sample() {
  const data = testData(TODAY, [2025, 2026, 2027])
  data.settings.flextime = {
    startBalanceHc: 1000,
    startDate: '2026-01-01',
    payouts: [],
    payoutSkips: []
  }
  return withDays(data, [
    dayEntry('2025-12-30', [iv('07:00', '17:00')]), // before start: ignored
    dayEntry('2026-11-09', [iv('07:00', '16:30')]), // 570-30 = 540 min = 900 -> +50
    dayEntry('2026-11-10', [], { absence: { type: 'flextime' } }), // -850
    dayEntry('2026-11-11', [], { absence: { type: 'vacation' } }), // 0
    dayEntry('2026-11-13', [iv('07:00', '12:00')]), // Fri 500 -> +50
    dayEntry('2026-11-30', [], { absence: { type: 'vacation' } }), // planned
    dayEntry('2026-12-24', [], { absence: { type: 'vacation' } }) // holiday -> 0
  ])
}

describe('getDayEntry / computeRange', () => {
  it('looks up entries by year', () => {
    const data = sample()
    expect(getDayEntry(data, '2026-11-09')?.intervals).toHaveLength(1)
    expect(getDayEntry(data, '2026-11-12')).toBeUndefined()
    expect(getDayEntry(data, '2031-01-01')).toBeUndefined()
  })
  it('returns one item per calendar day', () => {
    const days = computeRange(sample(), { from: '2026-11-09', to: '2026-11-15' }, TODAY)
    expect(days.map((d) => d.date)).toEqual([
      '2026-11-09',
      '2026-11-10',
      '2026-11-11',
      '2026-11-12',
      '2026-11-13',
      '2026-11-14',
      '2026-11-15'
    ])
    expect(days[3]?.issues).toEqual(['noData'])
  })
  it('works on empty data', () => {
    const data = testData(TODAY)
    expect(computeRange(data, { from: '2026-01-01', to: '2026-12-31' }, TODAY)).toHaveLength(365)
  })
})

describe('flextime', () => {
  it('sums deltas and adjustments from the start date', () => {
    const data = sample()
    expect(flextimeBalance(data, '2025-12-31', TODAY)).toBe(1000)
    expect(flextimeBalance(data, '2026-11-09', TODAY)).toBe(1050)
    expect(flextimeBalance(data, '2026-11-13', TODAY)).toBe(1050 - 850 + 50)
    data.adjustments.flextime.push(
      { id: 'a1', date: '2026-11-12', hc: -100, note: 'payout' },
      { id: 'a0', date: '2025-06-01', hc: 5000, note: 'before start' }
    )
    expect(flextimeBalance(data, '2026-11-13', TODAY)).toBe(150)
    expect(flextimeBalance(data, '2026-11-11', TODAY)).toBe(200)
  })
  it('produces a consistent daily series', () => {
    const data = sample()
    data.adjustments.flextime.push({ id: 'a1', date: '2026-11-12', hc: -100, note: '' })
    const series = flextimeSeries(data, { from: '2026-11-08', to: '2026-11-14' }, TODAY)
    expect(series.map((s) => s.balanceHc)).toEqual([1000, 1050, 200, 200, 100, 150, 150])
    for (const s of series) expect(s.balanceHc).toBe(flextimeBalance(data, s.date, TODAY))
  })
  it('series across the start date and year boundary', () => {
    const data = sample()
    const series = flextimeSeries(data, { from: '2025-12-29', to: '2026-01-02' }, TODAY)
    expect(series.every((s) => s.balanceHc === 1000)).toBe(true)
  })
})

describe('vacationSummary', () => {
  it('splits taken and planned and adds adjustments', () => {
    const data = sample()
    data.settings.vacation = {
      entitlementHcPerYear: 19250,
      carryOverHcByYear: { '2026': 1700 },
      yearStart: { month: 1, day: 1 }
    }
    data.adjustments.vacation.push(
      { id: 'v1', date: '2026-03-01', hc: 850, note: 'bonus day' },
      { id: 'v2', date: '2025-03-01', hc: 9999, note: 'other year' }
    )
    expect(vacationSummary(data, 2026, TODAY)).toEqual({
      startYear: 2026,
      from: '2026-01-01',
      to: '2026-12-31',
      entitlementHc: 19250,
      carryOverHc: 1700,
      adjustmentHc: 850,
      takenHc: 850,
      plannedHc: 850,
      remainingHc: 19250 + 1700 + 850 - 1700
    })
  })
  it('handles a year without data', () => {
    const s = vacationSummary(testData(TODAY), 2030, TODAY)
    expect(s.takenHc).toBe(0)
    expect(s.carryOverHc).toBe(0)
    expect(s.remainingHc).toBe(19250)
  })
})
