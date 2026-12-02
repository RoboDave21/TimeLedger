import { describe, expect, it } from 'vitest'
import { dayEntry, iv, testData, withDays } from '../demo/fixtures'
import { collectManualCredits } from '../stats/manualCredits'
import { collectUncredited } from '../stats/uncreditedTime'
import type { DayEntry, ManualCredit, TimeInterval } from '../types'
import { makeDayContext } from './context'
import { creditedWith } from './creditReason'
import { computeDay } from './dayComputation'
import { flextimeBalance } from './flextime'
import { appliedCredit, ruleTaken, withRuleCredit } from './manualCredit'

/**
 * Time credited by hand: the two worked examples of the design sketch
 * (docs/design/round-y/manual-credit.html), with fictitious times.
 */

const TUE = '2026-11-10' // day 1: started early, agreed
const MON = '2026-11-09' // day 2: only 20 min break, approved
const TODAY = '2026-11-20'
const EARLY = [iv('06:15', '12:00'), iv('12:30', '15:30')] // 30 min before 06:45
const SHORT_BREAK = [iv('07:10', '12:00'), iv('12:20', '16:05')] // 10 min break deducted

const ctx = makeDayContext(testData(TODAY), TODAY)
const run = (date: string, intervals: TimeInterval[], extra: Partial<DayEntry> = {}) =>
  computeDay(date, dayEntry(date, intervals, extra), ctx)

describe('what each rule took', () => {
  it('splits the frame cut into before the start and after the end', () => {
    const pieces = [
      { start: 375, end: 405 },
      { start: 1140, end: 1165 }
    ]
    expect(ruleTaken(pieces, 405, 10)).toEqual({ frameStart: 30, frameEnd: 25, break: 10 })
    expect(ruleTaken(pieces, null, 0)).toEqual({ frameStart: 0, frameEnd: 55, break: 0 })
  })
  it('caps every credit at what its rule took', () => {
    const taken = { frameStart: 30, frameEnd: 0, break: 10 }
    expect(appliedCredit({ frameStart: 45, frameEnd: 'all', break: 'all' }, taken)).toEqual({
      frameStart: 30,
      frameEnd: 0,
      break: 10
    })
    expect(appliedCredit({ frameStart: 20 }, taken)).toEqual({
      frameStart: 20,
      frameEnd: 0,
      break: 0
    })
  })
})

describe('day 1: 30 min before the frame start', () => {
  it('without credit the rules cut 30 min', () => {
    const d = run(TUE, EARLY)
    expect(d.ruleWorkedHc).toBe(825)
    expect(d.workedHc).toBe(825)
    expect(d.uncreditedMin).toBe(30)
    expect(d.overtimeHc).toBe(-25)
    expect(d.manualCreditHc).toBe(0)
  })
  it('"Credit anyway" credits all 30 min', () => {
    const d = run(TUE, EARLY, { manualCredit: { frameStart: 'all' } })
    expect(d.ruleWorkedHc).toBe(825)
    expect(d.workedHc).toBe(875)
    expect(d.manualCreditMin).toBe(30)
    expect(d.manualCreditHc).toBe(50)
    expect(d.uncreditedMin).toBe(0)
    expect(d.overtimeHc).toBe(25)
    expect(d.flexDeltaHc).toBe(25)
  })
  it('"Other value…" credits only part: 20 of the 30 min (minutes first, then hours)', () => {
    const d = run(TUE, EARLY, { manualCredit: { frameStart: 20 } })
    expect(d.manualCreditMin).toBe(20)
    // 495 + 20 = 515 min = 8.58 h
    expect(d.workedHc).toBe(858)
    expect(d.manualCreditHc).toBe(33)
    expect(d.uncreditedMin).toBe(10)
  })
  it('"all" follows a later clock edit; a number stays capped', () => {
    const later = [iv('06:25', '12:00'), iv('12:30', '15:30')] // only 20 min before 06:45
    expect(run(TUE, later, { manualCredit: { frameStart: 'all' } }).manualCreditMin).toBe(20)
    expect(run(TUE, later, { manualCredit: { frameStart: 25 } }).manualCreditMin).toBe(20)
  })
  it('a taken-over value wins: the credit by hand is ignored', () => {
    const d = run(TUE, EARLY, { manualCredit: { frameStart: 'all' }, workedOverrideHc: 850 })
    expect(d.workedHc).toBe(850)
    expect(d.manualCreditMin).toBe(0)
    expect(d.manualCreditHc).toBe(0)
  })
  it('the reason search ignores the credit (it varies the rules only)', () => {
    const entry = dayEntry(TUE, EARLY, { manualCredit: { frameStart: 'all' } })
    const plain = creditedWith({ date: TUE, entry, ctx, sapHc: 0, coreViolationHc: 0 })
    expect(plain.workedHc).toBe(825)
  })
})

describe('day 2: break of 20 min, 10 min deducted', () => {
  it('crediting the break gives back the 10 min', () => {
    expect(run(MON, SHORT_BREAK).workedHc).toBe(842)
    const d = run(MON, SHORT_BREAK, { manualCredit: { break: 'all' } })
    expect(d.breakDeductMin).toBe(10)
    expect(d.workedHc).toBe(858)
    expect(d.overtimeHc).toBe(8)
    // The break is no uncredited time.
    expect(d.uncreditedMin).toBe(0)
  })
  it('a credit for a rule that took nothing adds nothing', () => {
    expect(run(MON, SHORT_BREAK, { manualCredit: { frameStart: 'all' } }).workedHc).toBe(842)
  })
})

describe('changing the stored credit', () => {
  it('sets, changes and removes one rule', () => {
    let c: ManualCredit | undefined = withRuleCredit(undefined, 'frameStart', 'all', 30)
    expect(c).toEqual({ frameStart: 'all' })
    c = withRuleCredit(c, 'break', 5, 10)
    expect(c).toEqual({ frameStart: 'all', break: 5 })
    // The full amount typed is the same as "Credit anyway".
    expect(withRuleCredit(c, 'break', 10, 10)).toEqual({ frameStart: 'all', break: 'all' })
    c = withRuleCredit(c, 'frameStart', undefined, 30)
    expect(c).toEqual({ break: 5 })
    // 0 takes it back; nothing left = no field.
    expect(withRuleCredit(c, 'break', 0, 10)).toBeUndefined()
  })
  it('removing it brings the rule value back', () => {
    const credit = withRuleCredit({ frameStart: 'all' }, 'frameStart', undefined, 30)
    expect(run(TUE, EARLY, credit ? { manualCredit: credit } : {}).workedHc).toBe(825)
  })
})

describe('period figures', () => {
  const data = withDays(testData(TODAY), [
    dayEntry(MON, SHORT_BREAK, { manualCredit: { break: 'all' } }),
    dayEntry(TUE, EARLY, { manualCredit: { frameStart: 20 } })
  ])
  data.settings.flextime = {
    startBalanceHc: 0,
    startDate: '2026-11-01',
    payouts: [],
    payoutSkips: []
  }

  it('flextime counts the credit', () => {
    // Mon 858 - 850 = +8, Tue 858 - 850 = +8
    expect(flextimeBalance(data, '2026-11-10', TODAY)).toBe(16)
    const plain = withDays(testData(TODAY), [dayEntry(MON, SHORT_BREAK), dayEntry(TUE, EARLY)])
    plain.settings.flextime = data.settings.flextime
    expect(flextimeBalance(plain, '2026-11-10', TODAY)).toBe(-8 - 25)
  })
  it('the month list of hand credits and the rest of the uncredited time', () => {
    const c = makeDayContext(data, TODAY)
    const days = [MON, TUE].map((d) => computeDay(d, data.days['2026']![d], c))
    const credits = collectManualCredits(days)
    expect(credits.days.map((d) => [d.date, d.minutes, d.hc])).toEqual([
      [MON, 10, 16],
      [TUE, 20, 33]
    ])
    expect(credits.totalHc).toBe(49)
    const uncredited = collectUncredited(days, () => [])
    expect(uncredited.days).toHaveLength(1)
    expect(uncredited.days[0]).toMatchObject({ date: TUE, minutes: 10, creditedMin: 20 })
    expect(uncredited.totalMin).toBe(10)
  })
})
