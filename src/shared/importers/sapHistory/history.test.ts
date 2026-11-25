import { describe, expect, it } from 'vitest'
import { analyzeSapHistory, historySettings } from './analyze'
import { historyFiles } from './historyTestData'
import { reportText } from './reportText'

const settings = historySettings(null)
const report = analyzeSapHistory(historyFiles(), settings)
const year = (y: string) => report.rulesByYear.find((s) => s.key === y)!

describe('SAP history analysis', () => {
  it('sums up each file without names', () => {
    expect(report.files.map((f) => f.periods.map((p) => [p.from.slice(0, 7), p.layout]))).toEqual([
      [['2019-03', 'old']],
      [['2019-03', 'old']],
      [['2020-04', 'new']],
      [
        ['2020-05', 'new'],
        ['2020-06', 'new']
      ]
    ])
    expect(report.files[1]!.periods[0]).toMatchObject({
      days: 10,
      stampedDays: 7,
      provisionalDays: 2
    })
    expect(report.files[2]!.warnings).toEqual({ endBeforeStart: 1 })
    expect(report.files[3]!.warnings).toEqual({ endBeforeStart: 1 })
  })

  it('keeps the later print of a month and names the missing months', () => {
    expect(report.coverage.duplicates).toEqual([
      { from: '2019-03-01', to: '2019-03-31', files: [1, 2], kept: 2, reason: 'laterPrint' }
    ])
    expect(report.coverage.present).toEqual(['2019-03', '2020-04', '2020-05', '2020-06'])
    expect(report.coverage.missing).toHaveLength(12)
    expect(report.coverage.missing[0]).toBe('2019-04')
    expect(report.coverage.withProvisional).toEqual(['2019-03'])
  })

  it('finds the reason of each differing day', () => {
    const y2019 = year('2019')
    expect(y2019).toMatchObject({ stampedDays: 6, agree: 6, skipped: 0 })
    expect(y2019.afterFrame).toMatchObject({ days: 1, sapCutSame: 1 })
    const y = year('2020')
    expect(y).toMatchObject({ stampedDays: 8, skipped: 1, agree: 2, otherWithLabel: 1 })
    expect(y.reasons.breakDeduction.sapMore).toEqual({ days: 1, hc: 50 })
    expect(y.reasons.beforeFrame.sapMore).toEqual({ days: 1, hc: 75 })
    expect(y.reasons.afterFrame.sapLess).toEqual({ days: 1, hc: 50 })
    expect(y.reasons.coreTime.sapLess).toEqual({ days: 1, hc: 25 })
    expect(y.reasons.other.sapLess).toEqual({ days: 1, hc: 100 })
    expect(y.afterFrame).toMatchObject({ days: 1, sapCutMore: 1 })
    expect(y.beforeFrame).toMatchObject({ days: 1, sapCutNothing: 1 })
    expect(y.lunch).toMatchObject({ days: 1, same: 0, sapDeductedLess: { days: 1, hc: 50 } })
    expect(report.rulesByMonth.map((s) => s.key)).toEqual([
      '2019-03',
      '2020-04',
      '2020-05',
      '2020-06'
    ])
  })

  it('follows the flextime chain: payout, reset to 40, steps between months', () => {
    const [march, april, may, june] = report.flex
    expect(march).toMatchObject({ ownMismatchHc: 0, next: null })
    expect(april).toMatchObject({
      startHc: 4000,
      ownMismatchHc: 0,
      next: { gapHc: 0, kind: 'continues' }
    })
    expect(may!.transfers).toEqual([
      { date: '2020-05-29', hc: -1000, balanceAfterHc: 75, kind: 'payout' }
    ])
    expect(june!.transfers[0]).toMatchObject({ balanceAfterHc: 4000, kind: 'resetTo40' })
  })

  it('tracks the remaining vacation, short-time work and labels', () => {
    expect(report.vacation.map((v) => [v.month, v.jumpHc])).toEqual([
      ['2019-03', null],
      ['2020-04', 4000],
      ['2020-05', null],
      ['2020-06', 20000]
    ])
    expect(report.shortTimeSince).toBe('2020-04-01')
    expect(report.shortTimeByMonth).toEqual({
      '2020-04': { days: 2, kuaHc: 1300 },
      '2020-05': { days: 1, kuaHc: null }
    })
    expect(report.years).toEqual([
      {
        year: '2019',
        shortTimeDays: 0,
        labelDays: { businessTrip: 3, passiveTravel: 1, training: 1 }
      },
      {
        year: '2020',
        shortTimeDays: 3,
        labelDays: { businessTrip: 1, passiveTravel: 0, training: 0 }
      }
    ])
  })

  it('prints aggregates only: no clock times of a day, names, numbers or label text', () => {
    const text = reportText(report, settings, { settingsGiven: false, byMonth: false })
    for (const secret of [
      'Doe',
      'Jane',
      '1234',
      '4711',
      'Dienstreis',
      'Seminar',
      '07:40',
      '19:45',
      '.txt'
    ])
      expect(text).not.toContain(secret)
    // The only clock times are the rule settings in the first lines.
    const times = text
      .split('\n')
      .slice(2)
      .join('\n')
      .match(/\d{2}:\d{2}/g)
    expect(times).toBeNull()
    expect(text).toContain('break deduction: SAP more 1 days / 0.50 h')
    expect(text).toContain('2020-06-30 39.75 -> 40.00 (resetTo40)')
  })

  it('uses the rules of a given settings file', () => {
    const late = historySettings({ timeRules: { frameEnd: 20 * 60 } })
    expect(late.timeRules).toMatchObject({ frameStart: 405, frameEnd: 1200 })
    const r = analyzeSapHistory(historyFiles(), late).rulesByYear.find((s) => s.key === '2019')!
    // 19.03. until 19:30 is no longer cut by TimeLedger, but SAP cut it.
    expect(r.agree).toBe(5)
    expect(r.reasons.afterFrame.sapLess.days).toBe(1)
  })
})
