import { describe, expect, it } from 'vitest'
import { makeDayContext } from '../../rules/context'
import { computeDay } from '../../rules/dayComputation'
import { sapDifferenceOf } from '../../stats/sapDifferences'
import type { AppData, DayEntry, ManualCredit } from '../../types'
import { appData, check, TODAY } from './compareTestData'
import { confirmedManualCredits, takeAllValues, takeValueEntry } from './valueFixes'

/**
 * Time credited by hand against a later SAP time statement. The fixture's
 * Friday 6 Nov starts 06:40; SAP cuts 5 min before 06:45. With a frame start
 * of 07:00 the app's rules cut 20 min there, so SAP credits 15 min more:
 * crediting exactly those 15 min by hand agrees with SAP (5a), crediting all
 * 20 min differs (4a).
 */

const FRI = '2026-11-06'

function data(credit?: ManualCredit): AppData {
  const d = appData((days) =>
    days.map((e) => (e.date === FRI && credit ? { ...e, manualCredit: credit } : e))
  )
  d.settings.timeRules = { ...d.settings.timeRules, frameStart: 7 * 60 }
  return d
}

const dayOf = (checks: ReturnType<typeof check>, date: string) =>
  checks.flatMap((c) => c.days).find((d) => d.date === date)!

describe('SAP check with time credited by hand', () => {
  it('without a credit, SAP credits more than the rules', () => {
    const day = dayOf(check(data()), FRI)
    expect(day.differs).toBe(true)
    expect(day.diffs.find((d) => d.kind === 'credited')).not.toHaveProperty('manualMin')
  })

  it('SAP credits the same as rules + credit: the day agrees and is confirmed (5a)', () => {
    const d = data({ frameStart: 15 })
    const checks = check(d)
    const day = dayOf(checks, FRI)
    expect(day.differs).toBe(false)
    const ctx = makeDayContext(d, TODAY)
    const computed = computeDay(FRI, d.days['2026']![FRI], ctx)
    expect(day.confirmsManual).toEqual({ workedHc: computed.workedHc })
    expect(confirmedManualCredits(checks)).toEqual([{ date: FRI, workedHc: computed.workedHc }])
  })

  it('confirming stores SAP value, drops the credit, and the SAP mark replaces the pencil', () => {
    const d = data({ frameStart: 15 })
    const [value] = confirmedManualCredits(check(d))
    const entry: DayEntry = takeValueEntry(FRI, d.days['2026']![FRI], value!)
    expect(entry.manualCredit).toBeUndefined()
    expect(entry.workedOverrideSource).toBe('sapStatement')
    const ctx = makeDayContext(d, TODAY)
    const computed = computeDay(FRI, entry, ctx)
    expect(computed.manualCreditMin).toBe(0)
    const diff = sapDifferenceOf(computed, entry, ctx)
    expect(diff?.reason).toMatchObject({ kind: 'frameStart', sapCutMin: 5, rulesCutMin: 20 })
  })

  it('SAP credits differently: the day is listed with the hand credit and SAP value as fix (4a)', () => {
    const checks = check(data({ frameStart: 'all' }))
    const day = dayOf(checks, FRI)
    expect(day.differs).toBe(true)
    expect(day.confirmsManual).toBeUndefined()
    const credited = day.diffs.find((d) => d.kind === 'credited')
    expect(credited).toMatchObject({ manualMin: 20 })
    // SAP credited 15 of the 20 min: 5 min less than the app (rounded by SAP).
    expect(credited && credited.sapHc - credited.appHc).toBe(-9)
    expect(day.fix?.kind).toBe('takeValue')
    const all = takeAllValues(checks.find((c) => c.from <= FRI && c.to >= FRI)!)
    expect(all.map((v) => v.date)).toContain(FRI)
  })

  it('taking SAP value replaces the credit by hand', () => {
    const d = data({ frameStart: 'all' })
    const day = dayOf(check(d), FRI)
    if (day.fix?.kind !== 'takeValue') throw new Error('fix expected')
    const entry = takeValueEntry(FRI, d.days['2026']![FRI], {
      date: FRI,
      workedHc: day.fix.workedHc
    })
    expect(entry.manualCredit).toBeUndefined()
    expect(entry.workedOverrideHc).toBe(day.fix.workedHc)
    expect(
      dayOf(check({ ...d, days: { '2026': { ...d.days['2026']!, [FRI]: entry } } }), FRI).differs
    ).toBe(false)
  })
})

describe('the reason of a hand-credited day', () => {
  it('none when SAP credits exactly the rules (the row sentence says it)', () => {
    // Frame start 06:45 like SAP: SAP cuts the same 5 min as the rules, the hand credit is extra.
    const d = appData((days) =>
      days.map((e) => (e.date === FRI ? { ...e, manualCredit: { frameStart: 'all' } } : e))
    )
    const credited = dayOf(check(d), FRI).diffs.find((x) => x.kind === 'credited')
    expect(credited).toMatchObject({ manualMin: 5 })
    expect(credited).not.toHaveProperty('reason')
  })
})
