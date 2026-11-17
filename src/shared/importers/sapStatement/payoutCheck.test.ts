import { describe, expect, it } from 'vitest'
import { testData } from '../../demo'
import type { AppData, StatementPeriod, StatementTransfer } from '../../types'
import { payoutSkipMonth } from './fixes'
import { checkTransfers } from './payoutCheck'

const TODAY = '2026-12-05'

const transfer = (date: string, hc: number): StatementTransfer => ({
  from: date,
  to: date,
  code: '0005',
  text: 'Umbuchung: GLZ-Saldo',
  hc
})

function period(transfers: StatementTransfer[]): StatementPeriod {
  return {
    from: '2026-10-01',
    to: '2026-11-30',
    days: [],
    flexStartHc: null,
    flexEndHc: null,
    vacationRemainingHc: null,
    transfers,
    wageTypes: []
  }
}

function data(hcPerMonth = 1000): AppData {
  const d = testData(TODAY)
  d.settings.flextime = {
    startBalanceHc: 0,
    startDate: '2026-01-01',
    payouts: hcPerMonth > 0 ? [{ fromMonth: '2026-01', hcPerMonth }] : [],
    payoutSkips: []
  }
  return d
}

describe('flextime transfers against the monthly payout', () => {
  it('a month-end transfer of minus the payout is covered by the setting', () => {
    const r = checkTransfers(
      data(),
      period([transfer('2026-10-31', -1000), transfer('2026-11-30', -1000)])
    )
    expect(r.transfers.map((t) => [t.byPayout, t.correctionId])).toEqual([
      [true, null],
      [true, null]
    ])
    expect(r.missingPayouts).toEqual([])
  })

  it('another amount, another date or no setting is not covered', () => {
    const r = checkTransfers(
      data(),
      period([transfer('2026-10-31', -800), transfer('2026-11-27', -1000)])
    )
    expect(r.transfers.map((t) => t.byPayout)).toEqual([false, false])
    expect(r.missingPayouts.map((m) => m.date)).toEqual(['2026-10-31', '2026-11-30'])
    const none = checkTransfers(data(0), period([transfer('2026-10-31', -1000)]))
    expect(none.transfers[0]!.byPayout).toBe(false)
    expect(none.missingPayouts).toEqual([])
  })

  it('names a month end without a payout; the fix skips that month, which is then not reported', () => {
    const d = data()
    const r = checkTransfers(d, period([transfer('2026-10-31', -1000)]))
    expect(r.missingPayouts).toEqual([{ date: '2026-11-30', hc: 1000, cancelId: null }])
    expect(payoutSkipMonth(r.missingPayouts[0]!)).toBe('2026-11')
    d.settings.flextime.payoutSkips = ['2026-11']
    const after = checkTransfers(d, period([transfer('2026-10-31', -1000)]))
    expect(after.missingPayouts).toEqual([])
    expect(after.transfers[0]!.byPayout).toBe(true)
  })

  it('an older +hours correction still counts as cancelling the payout', () => {
    const d = data()
    d.adjustments.flextime = [{ id: 'c1', date: '2026-11-30', hc: 1000, note: 'not booked' }]
    const r = checkTransfers(d, period([transfer('2026-10-31', -1000)]))
    expect(r.missingPayouts).toEqual([{ date: '2026-11-30', hc: 1000, cancelId: 'c1' }])
  })

  it('a transfer in a skipped month is not covered by the payout', () => {
    const d = data()
    d.settings.flextime.payoutSkips = ['2026-10']
    const r = checkTransfers(d, period([transfer('2026-10-31', -1000)]))
    expect(r.transfers[0]!.byPayout).toBe(false)
  })

  it('a covered transfer that was also taken over as a correction counts twice', () => {
    const d = data()
    d.adjustments.flextime = [{ id: 'a1', date: '2026-10-31', hc: -1000, note: 'Umbuchung' }]
    const r = checkTransfers(
      d,
      period([transfer('2026-10-31', -1000), transfer('2026-11-30', -1000)])
    )
    expect(r.transfers.map((t) => [t.byPayout, t.correctionId])).toEqual([
      [true, 'a1'],
      [true, null]
    ])
  })

  it('a deviating transfer still finds its own correction', () => {
    const d = data()
    d.adjustments.flextime = [{ id: 'a1', date: '2026-10-15', hc: -500, note: '' }]
    const r = checkTransfers(d, period([transfer('2026-10-15', -500)]))
    expect(r.transfers[0]).toMatchObject({ byPayout: false, correctionId: 'a1' })
  })
})
