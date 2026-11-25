import { describe, expect, it } from 'vitest'
import { dayEntry, iv, testData, withDays } from '../demo/fixtures'
import type { DayEntry, Hc, IsoDate, TimeInterval } from '../types'
import { makeDayContext } from '../rules/context'
import { findCreditReason } from '../rules/creditReason'
import { computeRange } from '../rules/range'
import { sapDifferencesOf } from './sapDifferences'

/**
 * Days with a value taken from the SAP time statement: the reason SAP
 * credited differently (default rules: frame 06:45-19:00, 30 min break
 * Mon-Thu after 6 h, break window 11:30-13:30).
 */

const TODAY = '2026-11-30'

const sapDay = (date: IsoDate, intervals: TimeInterval[], workedHc: Hc, extra = {}): DayEntry =>
  dayEntry(date, intervals, {
    workedOverrideHc: workedHc,
    workedOverrideSource: 'sapStatement',
    ...extra
  })

const data = withDays(testData(TODAY), [
  // Mon: until 19:24, the rules cut 24 min (11.53 h); SAP cut nothing (11.93 h).
  sapDay('2026-11-02', [iv('06:58', '12:01'), iv('12:31', '19:24')], 1193),
  // Tue: from 06:40, the rules cut 5 min; SAP did not.
  sapDay('2026-11-03', [iv('06:40', '12:00'), iv('12:30', '15:30')], 833),
  // Thu: 15 min break, the rules deduct 15 more (8.97 h); SAP ignored the short break (8.72 h).
  sapDay('2026-11-05', [iv('07:30', '12:28'), iv('12:43', '16:58')], 872),
  // Mon: SAP deducted its core-time violation of 0.18 h (stored with the value).
  sapDay('2026-11-09', [iv('09:00', '12:00'), iv('12:30', '17:30')], 782, {
    workedOverrideCoreTimeHc: 18
  }),
  // Tue: SAP 0.25 h more, no rule explains it.
  sapDay('2026-11-10', [iv('07:30', '12:00'), iv('12:30', '16:00')], 825),
  // Wed: until 19:40, SAP cut only after 19:20.
  sapDay('2026-11-11', [iv('07:00', '12:00'), iv('12:30', '19:40')], 1183),
  // Thu: until 19:10, SAP cut from 18:45 on.
  sapDay('2026-11-12', [iv('07:00', '12:00'), iv('12:30', '19:10')], 1125),
  // Same as the rules: no difference. From the old Excel workbook: not SAP.
  sapDay('2026-11-13', [iv('07:00', '12:00')], 500),
  dayEntry('2026-11-16', [iv('06:00', '12:00')], {
    workedOverrideHc: 600,
    workedOverrideSource: 'legacyExcel'
  })
])

const days = computeRange(data, { from: '2026-11-01', to: '2026-11-30' }, TODAY)
const sum = sapDifferencesOf(data, days, TODAY)
const reasonOf = (date: IsoDate) => sum.days.find((d) => d.date === date)?.reason

describe('days with SAP’s value: why SAP credited differently', () => {
  it('lists only SAP values that differ, with rules, SAP and the difference', () => {
    expect(sum.days.map((d) => d.date)).toEqual([
      '2026-11-02',
      '2026-11-03',
      '2026-11-05',
      '2026-11-09',
      '2026-11-10',
      '2026-11-11',
      '2026-11-12'
    ])
    expect(sum.days[0]).toMatchObject({ rulesHc: 1153, sapHc: 1193, diffHc: 40 })
    expect(sum.days[0]!.clocked).toEqual([
      { start: 418, end: 721 },
      { start: 751, end: 1164 }
    ])
    expect(sum.totalHc).toBe(sum.days.reduce((s, d) => s + d.diffHc, 0))
  })

  it('SAP did not cut after the frame end / before the frame start', () => {
    expect(reasonOf('2026-11-02')).toEqual({
      kind: 'frameEnd',
      edge: 19 * 60,
      sapCutMin: 0,
      rulesCutMin: 24
    })
    expect(reasonOf('2026-11-03')).toEqual({
      kind: 'frameStart',
      edge: 6 * 60 + 45,
      sapCutMin: 0,
      rulesCutMin: 5
    })
  })

  it('SAP deducted another break', () => {
    expect(reasonOf('2026-11-05')).toEqual({ kind: 'break', sapMin: 30, rulesMin: 15 })
  })

  it('core time only with the stored hint; otherwise unknown', () => {
    expect(reasonOf('2026-11-09')).toEqual({ kind: 'coreTime', hc: 18 })
    expect(reasonOf('2026-11-10')).toEqual({ kind: 'unknown' })
  })

  it('SAP’s frame edge elsewhere: cut less, or more on a day stamped near the edge', () => {
    expect(reasonOf('2026-11-11')).toEqual({
      kind: 'frameEnd',
      edge: 19 * 60,
      sapCutMin: 20,
      rulesCutMin: 40
    })
    expect(reasonOf('2026-11-12')).toEqual({
      kind: 'frameEnd',
      edge: 19 * 60,
      sapCutMin: 25,
      rulesCutMin: 10
    })
  })

  it('does not move an edge inwards on a day ending far from it', () => {
    const entry = dayEntry('2026-11-10', [iv('07:30', '12:00'), iv('12:30', '16:00')])
    const ctx = makeDayContext(data, TODAY)
    const less = findCreditReason({ date: entry.date, entry, ctx, sapHc: 760, coreViolationHc: 0 })
    expect(less).toEqual({ kind: 'unknown' })
  })
})
