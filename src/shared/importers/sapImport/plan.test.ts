import { describe, expect, it } from 'vitest'
import type { DayOutcome } from './types'
import { planSapImport } from './plan'
import { existingData, importFiles, TODAY } from './sapImportTestData'

const SAP_START = { vacationYearStart: { month: 9, day: 1 } }
const plan = planSapImport(existingData(), importFiles(), TODAY, SAP_START)
const outcome = (date: string): DayOutcome | undefined => plan.days.find((d) => d.date === date)

describe('import of old SAP statements: days', () => {
  it('keeps the later print and names missing months', () => {
    expect(plan.duplicates).toMatchObject([{ from: '2019-03-01', kept: 2, reason: 'laterPrint' }])
    expect(plan.missingMonths[0]).toBe('2019-05')
    expect(plan.missingMonths).toContain('2020-08')
    expect(plan.missingMonths).toHaveLength(11)
  })

  it('fills empty days with stampings and whole-day absences', () => {
    expect(outcome('2019-03-18')).toMatchObject({ kind: 'times' })
    expect(outcome('2019-03-20')).toMatchObject({
      kind: 'times',
      labels: ['businessTrip', 'passiveTravel']
    })
    const trip = outcome('2019-04-02')
    expect(trip?.kind === 'times' && trip.entry.intervals.map((i) => i.kind)).toEqual([
      'businessTrip',
      'office'
    ])
    expect(outcome('2019-03-21')).toMatchObject({ kind: 'absence', type: 'training' })
    expect(outcome('2019-04-03')).toMatchObject({ kind: 'absence', type: 'shortTime' })
    expect(outcome('2019-04-04')).toMatchObject({ kind: 'absence', type: 'training' })
    expect(outcome('2019-04-05')).toMatchObject({ kind: 'absence', type: 'vacation' })
    expect(outcome('2019-04-08')).toMatchObject({ kind: 'absence', type: 'otherPaid' })
    expect(outcome('2019-03-23')).toEqual({ kind: 'free', date: '2019-03-23' })
    expect(outcome('2019-04-22')).toEqual({ kind: 'free', date: '2019-04-22' })
  })

  it('skips planned days, warned days and unknown labels', () => {
    expect(outcome('2019-03-27')).toMatchObject({ kind: 'skipped', reason: 'provisional' })
    expect(outcome('2019-03-28')).toMatchObject({ kind: 'skipped', reason: 'provisional' })
    expect(outcome('2019-04-10')).toMatchObject({ kind: 'skipped', reason: 'warning' })
    expect(outcome('2019-04-09')).toMatchObject({
      kind: 'skipped',
      reason: 'unknownLabel',
      label: 'Unbez.Url'
    })
  })

  it("keeps SAP's value where the rules credit differently, with the reason", () => {
    const late = outcome('2019-04-01')
    expect(late?.kind === 'times' && late.entry).toMatchObject({
      workedOverrideHc: 1150,
      workedOverrideSource: 'sapStatement'
    })
    const core = outcome('2019-04-11')
    expect(core?.kind === 'times' && core.entry).toMatchObject({
      workedOverrideHc: 775,
      workedOverrideCoreTimeHc: 25
    })
    expect(plan.ruleDifferences.map((r) => [r.date, r.reason.kind, r.taken])).toEqual([
      ['2019-04-01', 'frameEnd', true],
      ['2019-04-11', 'coreTime', true]
    ])
    const plain = outcome('2019-03-18')
    expect(plain?.kind === 'times' && plain.entry.workedOverrideHc).toBeUndefined()
  })

  it("never fills or changes TimeLedger's own period, only compares it", () => {
    expect(outcome('2020-09-01')).toEqual({ kind: 'existing', date: '2020-09-01', differs: false })
    expect(outcome('2020-09-02')).toEqual({ kind: 'existing', date: '2020-09-02', differs: false })
    expect(outcome('2020-09-03')).toEqual({ kind: 'existing', date: '2020-09-03', differs: true })
  })

  it('takes the public holidays as SAP has them', () => {
    expect(plan.holidays).toEqual([
      {
        year: 2019,
        newYear: true,
        add: [{ date: '2019-06-21', label: 'BetrMA nicht anwesend' }],
        remove: []
      }
    ])
  })

  it("keeps SAP's monthly balances of every period", () => {
    expect(plan.balances.map((b) => b.month)).toEqual([
      '2019-03',
      '2019-04',
      '2019-06',
      '2019-07',
      '2019-08',
      '2019-09',
      '2019-10',
      '2020-09'
    ])
    expect(plan.balances[0]).toEqual({
      month: '2019-03',
      flexStartHc: 1200,
      flexEndHc: 478,
      vacationRemainingHc: 16000,
      printed: '2019-03-22'
    })
  })
})

describe('import of old SAP statements: vacation', () => {
  const years = plan.vacation.years
  it('suggests the vacation year start SAP shows (1 September); only a confirmed one changes it', () => {
    // Review finding (W3): the start was changed silently to 1 September.
    const unconfirmed = planSapImport(existingData(), importFiles(), TODAY)
    expect(unconfirmed.vacation.yearStart).toBeNull()
    expect(unconfirmed.vacation.suggestedStart).toEqual({ month: 9, day: 1 })
    expect(plan.vacation.yearStart).toEqual({
      old: { month: 1, day: 1 },
      new: { month: 9, day: 1 }
    })
    expect(plan.vacation.suggestedStart).toEqual({ month: 9, day: 1 })
  })

  it('sets the carry-over so the remaining vacation matches SAP', () => {
    expect(years.map((y) => [y.startYear, y.status, y.carryOverHc, y.extraHc])).toEqual([
      [2018, 'set', -3250, 0],
      [2019, 'set', 15100, 1200],
      [2020, 'protected', null, 0]
    ])
    expect(years[0]!.differences).toEqual([])
    expect(years[1]!.differences).toEqual([])
    expect(years[1]!.grantedHc).toBe(20450)
    expect(plan.vacation.corrections).toEqual([{ date: '2019-09-01', hc: 1200, startYear: 2019 }])
  })

  it('lists a year with TimeLedger days as a difference instead of changing it', () => {
    expect(years[2]!.differences).toEqual([{ month: '2020-09', appHc: 19250, sapHc: 30000 }])
  })
})
