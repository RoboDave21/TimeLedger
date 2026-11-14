import { describe, expect, it } from 'vitest'
import { dayEntry, iv, testData, withDays } from '../demo/fixtures'
import type { AppData, FlextimeSettings } from '../types'
import { flextimeBalance, flextimeSeries } from './flextime'
import { cleanPayouts, payoutOfMonth, payoutsBetween } from './flextimePayout'

const TODAY = '2026-11-20'

const settings = (
  payouts: FlextimeSettings['payouts'],
  startDate = '2026-01-01'
): FlextimeSettings => ({
  startBalanceHc: 0,
  startDate,
  payouts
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

  it('without payout rows nothing changes', () => {
    const data = sample()
    data.settings.flextime.payouts = []
    expect(flextimeBalance(data, '2026-10-31', TODAY)).toBe(2050)
  })
})
