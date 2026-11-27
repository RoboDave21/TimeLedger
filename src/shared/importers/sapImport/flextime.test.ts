import { describe, expect, it } from 'vitest'
import { eachDay } from '../../calendar/dates'
import { flextimeBalance } from '../../rules/flextime'
import type { FlexCorrectionPlan, SapImportTexts } from './types'
import { applySapImport } from './apply'
import { planSapImport } from './plan'
import { existingData, importFiles, TODAY } from './sapImportTestData'

const texts: SapImportTexts = {
  flexNote: (c: FlexCorrectionPlan) => c.reason,
  vacationExtraNote: () => 'laut SAP',
  holidayName: (_date, label) => `SAP: ${label}`,
  sapLabelNote: (label) => `SAP: ${label}`
}

const before = existingData()
const plan = planSapImport(before, importFiles(), TODAY)
const flex = plan.flextime!

describe('import of old SAP statements: flextime', () => {
  it('moves the start to the first statement with its start balance', () => {
    expect(flex.old).toEqual({ startDate: '2020-09-01', startBalanceHc: 600 })
    expect(flex.startDate).toBe('2019-03-01')
    expect(flex.startBalanceHc).toBe(1200)
    expect(flex.protectedFrom).toBe('2020-09-01')
    expect(flex.sapAtJunctionHc).toBe(500)
  })

  it('turns the payouts SAP made into as few rows as possible', () => {
    expect(flex.payouts).toEqual([
      { fromMonth: '2019-06', hcPerMonth: 1000 },
      { fromMonth: '2020-09', hcPerMonth: 1500 }
    ])
    // August 2019 paid nothing; October 2020 is the old setting (2019-01 lay before the old start).
    expect(flex.payoutSkips).toEqual(['2019-08', '2020-10'])
  })

  it('explains every other gap with one correction and its reason', () => {
    const missing = ['2019-11', '2019-12', ...Array.from({ length: 8 }, (_, i) => `2020-0${i + 1}`)]
    expect(flex.corrections).toEqual([
      { date: '2019-04-01', hc: 2622, reason: 'resetTo40' },
      { date: '2019-06-01', hc: -450, reason: 'missingMonth', months: ['2019-05'] },
      { date: '2019-07-15', hc: 200, reason: 'transfer', text: 'Umbuchung: GLZ-Saldo' },
      { date: '2019-08-01', hc: -100, reason: 'recalculation' },
      { date: '2020-09-01', hc: 11425, reason: 'missingMonth', months: missing },
      { date: '2020-09-01', hc: 100, reason: 'junction' }
    ])
  })

  it("ends each imported month on SAP's next start", () => {
    const step = (m: string) => flex.months.find((s) => s.month === m)!
    expect(step('2019-03')).toMatchObject({ payoutHc: 0, appEndHc: 1378, sapEndHc: 478 })
    expect(step('2019-06')).toMatchObject({ payoutHc: 1000, appEndHc: 1875 })
    expect(step('2019-07').appEndHc).toBe(1175) // + old correction 1,00 h -> recalculation in August
    expect(step('2019-08')).toMatchObject({ payoutHc: 1000, skipped: true, appEndHc: 1075 })
    expect(step('2019-09')).toMatchObject({ payoutHc: 1000, appEndHc: 75 })
    expect(flex.months.map((s) => s.month).slice(-1)).toEqual(['2020-08'])
  })

  it('keeps every balance of the old period exactly as it was', () => {
    const after = applySapImport(before, plan, texts)
    for (const date of eachDay({ from: '2020-09-01', to: '2021-03-31' }))
      expect([date, flextimeBalance(after, date, TODAY)]).toEqual([
        date,
        flextimeBalance(before, date, TODAY)
      ])
    // Before the old start the balance now follows SAP's chain.
    expect(flextimeBalance(after, '2019-09-30', TODAY)).toBe(75)
    expect(flextimeBalance(after, '2019-04-30', TODAY)).toBe(3325)
  })

  it('changes nothing about flextime when nothing older is imported', () => {
    const after = applySapImport(before, plan, texts)
    const again = planSapImport(after, importFiles(), TODAY)
    expect(again.flextime).toBeNull()
  })
})
