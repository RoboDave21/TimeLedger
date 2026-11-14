import { describe, expect, it } from 'vitest'
import { dayEntry, iv, testData, withDays } from '../demo/fixtures'
import { computeRange } from '../rules/range'
import { collectUncredited, uncreditedOf } from './uncreditedTime'

const TODAY = '2026-11-30'

const data = withDays(testData(TODAY), [
  dayEntry('2026-11-05', [iv('07:00', '12:00'), iv('12:30', '19:25')]),
  dayEntry('2026-11-03', [iv('06:20', '11:45'), iv('12:15', '16:10')]),
  // Settled: the time system credited something else, entered by hand.
  dayEntry('2026-11-04', [iv('06:00', '16:00')], { workedOverrideHc: 925 }),
  // Inside the frame: nothing cut.
  dayEntry('2026-11-06', [iv('07:30', '12:00')]),
  // Touching intervals before the frame: one piece.
  dayEntry('2026-11-10', [iv('06:00', '06:30'), iv('06:30', '12:00', 'homeoffice')])
])

describe('uncredited time of a period', () => {
  const days = computeRange(data, { from: '2026-11-01', to: '2026-11-30' }, TODAY)
  const sum = uncreditedOf(data, days)

  it('lists the days by date with clocked times, pieces and amount', () => {
    expect(sum.days.map((d) => d.date)).toEqual(['2026-11-03', '2026-11-05', '2026-11-10'])
    const first = sum.days[0]
    expect(first.clocked).toEqual([
      { start: 380, end: 705 },
      { start: 735, end: 970 }
    ])
    expect(first.pieces).toEqual([{ start: 380, end: 405 }])
    expect(first.minutes).toBe(25)
    expect(first.hc).toBe(42)
    expect(sum.days[2].pieces).toEqual([{ start: 360, end: 405 }])
  })

  it('totals are the sum of the rows', () => {
    expect(sum.totalMin).toBe(25 + 25 + 45)
    expect(sum.totalHc).toBe(sum.days.reduce((s, d) => s + d.hc, 0))
  })

  it('leaves out settled days and returns an empty summary without cut time', () => {
    expect(sum.days.some((d) => d.date === '2026-11-04')).toBe(false)
    const none = collectUncredited(
      days.filter((d) => d.date === '2026-11-06'),
      () => []
    )
    expect(none).toEqual({ days: [], totalHc: 0, totalMin: 0 })
  })

  it('agrees with the day computation (same pieces as the day panel uses)', () => {
    for (const row of sum.days) {
      const d = days.find((x) => x.date === row.date)!
      expect(row.minutes).toBe(d.frameCutMin)
    }
  })
})
