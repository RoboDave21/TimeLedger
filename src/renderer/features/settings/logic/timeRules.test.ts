import { describe, expect, it } from 'vitest'
import { defaultSettings } from '@shared/defaults'
import type { TimeRules } from '@shared/types'
import { checkTimeRules } from './timeRulesCheck'
import { workedExample } from './workedExample'

const defaults = (): TimeRules => defaultSettings('2026-11-13').timeRules

describe('checkTimeRules', () => {
  it('accepts the defaults and an open frame', () => {
    expect(checkTimeRules(defaults())).toEqual([])
    expect(checkTimeRules({ ...defaults(), frameStart: null, frameEnd: null })).toEqual([])
  })

  it('reports a frame or window that ends before it starts', () => {
    expect(checkTimeRules({ ...defaults(), frameStart: 19 * 60 })).toEqual(['frameOrder'])
    expect(checkTimeRules({ ...defaults(), breakWindowEnd: 11 * 60 })).toEqual(['windowOrder'])
  })

  it('reports breaks out of range', () => {
    const rules = defaults()
    rules.minBreakByWeekday = [30, 30, 30, 30, 300, 0, 0]
    expect(checkTimeRules(rules)).toEqual(['breakRange'])
    expect(checkTimeRules({ ...defaults(), breakAppliesAfter: 17 * 60 })).toEqual([
      'breakAfterRange'
    ])
  })
})

describe('workedExample', () => {
  it('07:45 - 16:23 on a Monday without a break gives 8.13 h with the defaults', () => {
    expect(workedExample(defaults())).toEqual({
      weekday: 0,
      start: 465,
      end: 983,
      clockedMin: 518,
      frameCutMin: 0,
      breakDeductMin: 30,
      creditedHc: 813
    })
  })

  it('follows the current values', () => {
    const rules = { ...defaults(), frameStart: 8 * 60, breakAppliesAfter: 8 * 60 }
    rules.minBreakByWeekday = [0, 45, 45, 45, 0, 0, 0]
    const ex = workedExample(rules)
    expect(ex.weekday).toBe(1)
    expect(ex.frameCutMin).toBe(15)
    // 503 credited minutes, 23 beyond 8 h: only 23 of the 45 missing minutes are deducted.
    expect(ex.breakDeductMin).toBe(23)
    expect(ex.creditedHc).toBe(800)
  })

  it('uses Monday when no weekday has a break', () => {
    const rules = defaults()
    rules.minBreakByWeekday = [0, 0, 0, 0, 0, 0, 0]
    expect(workedExample(rules)).toMatchObject({ weekday: 0, breakDeductMin: 0, creditedHc: 863 })
  })
})
