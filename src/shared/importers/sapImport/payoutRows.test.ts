import { describe, expect, it } from 'vitest'
import { payoutRowsFrom, type PayoutCandidate } from './payoutRows'

const months = (values: (number | null)[], printed: number[] = []): PayoutCandidate[] =>
  values.map((hc, i) => ({
    month: `2018-${String(i + 1).padStart(2, '0')}`,
    hc,
    ...(printed.includes(i) ? { printed: true } : {})
  }))

describe('monthly payout rows from what SAP paid', () => {
  it('makes one row per amount and skips single months without payout', () => {
    const r = payoutRowsFrom(months([0, 1500, 1500, 0, 1500, 2000, 2000, null, 2500, 1000]))
    expect(r.rows).toEqual([
      { fromMonth: '2018-02', hcPerMonth: 1500 },
      { fromMonth: '2018-06', hcPerMonth: 2000 },
      { fromMonth: '2018-09', hcPerMonth: 2500 },
      { fromMonth: '2018-10', hcPerMonth: 1000 }
    ])
    expect(r.skips).toEqual(['2018-04'])
    expect(r.paid.get('2018-08')).toBe(2000) // unknown month: the row goes on
    expect(r.paid.get('2018-01')).toBe(0)
  })

  it('stops the payout with a 0 h row after three months without one', () => {
    const r = payoutRowsFrom(months([1000, 0, 0, 0, 1000, 0, 0, 1000]))
    expect(r.rows).toEqual([
      { fromMonth: '2018-01', hcPerMonth: 1000 },
      { fromMonth: '2018-02', hcPerMonth: 0 },
      { fromMonth: '2018-05', hcPerMonth: 1000 }
    ])
    expect(r.skips).toEqual(['2018-06', '2018-07'])
  })

  it('counts an odd amount between two equal ones as that amount, unless SAP printed it', () => {
    expect(payoutRowsFrom(months([2000, 2350, 2000])).rows).toEqual([
      { fromMonth: '2018-01', hcPerMonth: 2000 }
    ])
    expect(payoutRowsFrom(months([2000, 2350, 2000], [1])).rows).toHaveLength(3)
  })
})
