import { describe, expect, it } from 'vitest'
import { dayEntry, iv, testData, withDays } from '../demo/fixtures'
import type { AppData, FlextimeSettings } from '../types'
import { flextimeBalance, flextimeSeries } from './flextime'
import {
  cleanPayouts,
  cleanPayoutSkips,
  monthPayout,
  payoutOfMonth,
  payoutsBetween,
  withPayoutSkip
} from './flextimePayout'

const TODAY = '2026-11-20'

const settings = (
  payouts: FlextimeSettings['payouts'],
  startDate = '2026-01-01',
  payoutSkips: string[] = []
): FlextimeSettings => ({
  startBalanceHc: 0,
  startDate,
  payouts,
  payoutSkips
})

describe('monthly payout rows', () => {
  it('keeps valid rows only, sorted, one per month', () => {
    const rows = cleanPayouts([
      { fromMonth: '2026-09', hcPerMonth: 500 },
      { fromMonth: '2026-03', hcPerMonth: 1000 },
      { fromMonth: '2026-13', hcPerMonth: 1000 },
      { fromMonth: '2026-04', hcPerMonth: -100 },
      { fromMonth: '2026-05', hcPerMonth: 10.5 },
      { fromMonth: '2026-09', hcPerMonth: 700 },
      null
    ])
    expect(rows).toEqual([
      { fromMonth: '2026-03', hcPerMonth: 1000 },
      { fromMonth: '2026-09', hcPerMonth: 700 }
    ])
    expect(cleanPayouts(undefined)).toEqual([])
  })

  it('applies a row from its month until the next row; 0 h stops it', () => {
    const rows = [
      { fromMonth: '2026-03', hcPerMonth: 1000 },
      { fromMonth: '2026-06', hcPerMonth: 0 },
      { fromMonth: '2026-09', hcPerMonth: 500 }
    ]
    expect(payoutOfMonth(rows, '2026-02')).toBe(0)
    expect(payoutOfMonth(rows, '2026-03')).toBe(1000)
    expect(payoutOfMonth(rows, '2026-05')).toBe(1000)
    expect(payoutOfMonth(rows, '2026-07')).toBe(0)
    expect(payoutOfMonth(rows, '2027-01')).toBe(500)
    expect(payoutsBetween(settings(rows), '2026-01-01', '2026-10-31')).toEqual([
      { date: '2026-03-31', hc: 1000 },
      { date: '2026-04-30', hc: 1000 },
      { date: '2026-05-31', hc: 1000 },
      { date: '2026-09-30', hc: 500 },
      { date: '2026-10-31', hc: 500 }
    ])
  })

  it('counts only month ends inside the range and on or after the start date', () => {
    const rows = [{ fromMonth: '2025-01', hcPerMonth: 1000 }]
    expect(payoutsBetween(settings(rows, '2026-10-15'), '2026-01-01', '2026-11-29')).toEqual([
      { date: '2026-10-31', hc: 1000 }
    ])
    expect(payoutsBetween(settings(rows), '2026-02-01', '2026-02-27')).toEqual([])
    expect(payoutsBetween(settings([]), '2026-01-01', '2026-12-31')).toEqual([])
  })
})

describe('skipped months', () => {
  const rows = [{ fromMonth: '2026-03', hcPerMonth: 1000 }]

  it('keeps valid months only, sorted, each once', () => {
    expect(cleanPayoutSkips(['2026-09', '2026-13', 'x', 7, '2026-04', '2026-09'])).toEqual([
      '2026-04',
      '2026-09'
    ])
    expect(cleanPayoutSkips(undefined)).toEqual([])
  })

  it('adds and removes a month', () => {
    expect(withPayoutSkip(['2026-09'], '2026-04', true)).toEqual(['2026-04', '2026-09'])
    expect(withPayoutSkip(['2026-04', '2026-09'], '2026-04', true)).toEqual(['2026-04', '2026-09'])
    expect(withPayoutSkip(['2026-04', '2026-09'], '2026-04', false)).toEqual(['2026-09'])
    expect(withPayoutSkip(undefined, 'nope', true)).toEqual([])
  })

  it('a skipped month has no payout at its end; the others still do', () => {
    const s = settings(rows, '2026-01-01', ['2026-04', '2026-13'])
    expect(payoutsBetween(s, '2026-03-01', '2026-05-31')).toEqual([
      { date: '2026-03-31', hc: 1000 },
      { date: '2026-05-31', hc: 1000 }
    ])
  })

  it('names the payout of one month end, skipped or not', () => {
    const s = settings(rows, '2026-04-10', ['2026-05'])
    expect(monthPayout(s, '2026-04')).toEqual({ date: '2026-04-30', hc: 1000, skipped: false })
    expect(monthPayout(s, '2026-05')).toEqual({ date: '2026-05-31', hc: 1000, skipped: true })
    expect(monthPayout(s, '2026-02')).toBeNull() // before the first row
    expect(monthPayout(settings(rows, '2026-05-01'), '2026-04')).toBeNull() // before the start date
    expect(
      monthPayout(settings([...rows, { fromMonth: '2026-06', hcPerMonth: 0 }]), '2026-06')
    ).toBeNull()
  })

  it('an old settings file without the list behaves as before', () => {
    const s = { startBalanceHc: 0, startDate: '2026-01-01', payouts: rows } as FlextimeSettings
    expect(payoutsBetween(s, '2026-03-01', '2026-04-30')).toHaveLength(2)
    expect(monthPayout(s, '2026-03')?.skipped).toBe(false)
  })
})

describe('flextime balance with a monthly payout', () => {
  function sample(): AppData {
    const data = withDays(testData(TODAY), [
      dayEntry('2026-10-30', [iv('07:00', '12:00')]), // Fri +0.50
      dayEntry('2026-11-02', [iv('07:00', '16:30')]) // Mon +0.50
    ])
    data.settings.flextime = settings([{ fromMonth: '2026-10', hcPerMonth: 1000 }], '2026-10-01')
    data.settings.flextime.startBalanceHc = 2000
    return data
  }

  it('drops by the payout at the month end, not before', () => {
    const data = sample()
    expect(flextimeBalance(data, '2026-10-30', TODAY)).toBe(2050)
    expect(flextimeBalance(data, '2026-10-31', TODAY)).toBe(1050)
    expect(flextimeBalance(data, TODAY, TODAY)).toBe(1100)
  })

  it('the daily series agrees with the balance on every day', () => {
    const data = sample()
    const series = flextimeSeries(data, { from: '2026-10-29', to: '2026-11-03' }, TODAY)
    expect(series.map((s) => s.balanceHc)).toEqual([2000, 2050, 1050, 1050, 1100, 1100])
    for (const s of series) expect(s.balanceHc).toBe(flextimeBalance(data, s.date, TODAY))
  })

  it('a skipped month leaves the balance untouched at its end', () => {
    const data = sample()
    data.settings.flextime.payoutSkips = ['2026-10']
    expect(flextimeBalance(data, '2026-10-31', TODAY)).toBe(2050)
    const series = flextimeSeries(data, { from: '2026-10-30', to: '2026-11-02' }, TODAY)
    expect(series.map((s) => s.balanceHc)).toEqual([2050, 2050, 2050, 2100])
  })

  it('without payout rows nothing changes', () => {
    const data = sample()
    data.settings.flextime.payouts = []
    expect(flextimeBalance(data, '2026-10-31', TODAY)).toBe(2050)
  })
})
