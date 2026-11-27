import { describe, expect, it } from 'vitest'
import { getDayEntry } from '../../rules/context'
import { vacationRemainingAt } from '../../rules/vacation'
import type { SapImportTexts } from './types'
import { applySapImport } from './apply'
import { planSapImport } from './plan'
import { cleanSapBalances, mergeSapBalances } from './sapBalances'
import { existingData, importFiles, TODAY } from './sapImportTestData'

const texts: SapImportTexts = {
  flexNote: (c) => (c.reason === 'missingMonth' ? `${c.months!.join(', ')} fehlt` : c.reason),
  vacationExtraNote: () => 'laut SAP',
  holidayName: (_date, label) => `SAP: ${label}`,
  sapLabelNote: (label) => `SAP: ${label}`
}

const before = existingData()
const SAP_START = { vacationYearStart: { month: 9, day: 1 } }
const plan = planSapImport(before, importFiles(), TODAY, SAP_START)
let n = 0
const after = applySapImport(before, plan, texts, (p) => `${p}-${++n}`)

describe('applying the import of old SAP statements', () => {
  it('writes the filled days and leaves the existing ones as they were', () => {
    expect(getDayEntry(after, '2019-04-03')?.absence).toEqual({ type: 'shortTime' })
    expect(getDayEntry(after, '2019-04-01')?.workedOverrideHc).toBe(1150)
    expect(getDayEntry(after, '2019-04-10')).toBeUndefined()
    expect(getDayEntry(after, '2020-09-03')).toBeUndefined()
    expect(after.days['2020']).toBe(before.days['2020'])
  })

  it('writes the holidays, the settings and the corrections', () => {
    const y2019 = after.holidays['2019']!
    expect(y2019.find((h) => h.date === '2019-06-21')?.name).toBe('SAP: BetrMA nicht anwesend')
    expect(y2019.some((h) => h.date === '2019-08-15')).toBe(true)
    expect(y2019.find((h) => h.date === '2019-04-22')?.key).toBe('easterMonday')
    expect(after.holidays['2020']).toBe(before.holidays['2020'])
    expect(after.settings.flextime).toEqual({
      startDate: '2019-03-01',
      startBalanceHc: 1200,
      payouts: plan.flextime!.payouts,
      payoutSkips: ['2019-08', '2020-10']
    })
    expect(after.adjustments.flextime.slice(0, 2)).toEqual(before.adjustments.flextime)
    expect(after.adjustments.flextime[3]).toEqual({
      id: 'adj-2',
      date: '2019-06-01',
      hc: -450,
      note: '2019-05 fehlt'
    })
    expect(after.adjustments.vacation).toEqual([
      { id: 'adj-7', date: '2019-09-01', hc: 1200, note: 'laut SAP' }
    ])
  })

  it("matches SAP's remaining vacation and keeps SAP's balances", () => {
    expect(after.settings.vacation.yearStart).toEqual({ month: 9, day: 1 })
    expect(after.settings.vacation.carryOverHcByYear).toEqual({ '2018': -3250, '2019': 15100 })
    expect(vacationRemainingAt(after, '2019-08-31', TODAY)).toBe(15100)
    expect(vacationRemainingAt(after, '2019-09-30', TODAY)).toBe(34700)
    expect(Object.keys(after.sapBalances)).toHaveLength(8)
    expect(after.sapBalances['2019-09']).toMatchObject({
      flexEndHc: 75,
      vacationRemainingHc: 34700
    })
  })

  it('changes nothing when the same files are imported again', () => {
    const again = planSapImport(after, importFiles(), TODAY, SAP_START)
    expect(again.days.filter((d) => d.kind === 'times' || d.kind === 'absence')).toEqual([])
    expect(again.holidays).toEqual([])
    expect(again.flextime).toBeNull()
    expect(again.vacation.corrections).toEqual([])
    expect(again.vacation.years.every((y) => y.status === 'protected')).toBe(true)
    expect(applySapImport(after, again, texts)).toEqual(after)
  })
})

describe("SAP's stored monthly balances", () => {
  const march = {
    month: '2019-03',
    flexStartHc: 1200,
    flexEndHc: 478,
    vacationRemainingHc: null,
    printed: '2019-03-22'
  }

  it('keeps a later print and the same object when nothing changes', () => {
    const doc = { '2019-03': march }
    expect(mergeSapBalances(doc, [march])).toBe(doc)
    expect(mergeSapBalances(doc, [{ ...march, flexEndHc: 0, printed: '2019-03-15' }])).toBe(doc)
    expect(
      mergeSapBalances(doc, [{ ...march, flexEndHc: 1234, printed: '2019-04-02' }])['2019-03']!
        .flexEndHc
    ).toBe(1234)
  })

  it('takes a balance a later print lacks from the other print; a 0,00 it shows wins', () => {
    const then = { ...march, vacationRemainingHc: 12000 }
    const doc = { '2019-03': then }
    const reprint = {
      ...then,
      flexEndHc: 0,
      vacationRemainingHc: null,
      printed: '2026-11-27'
    }
    const merged = mergeSapBalances(doc, [reprint])['2019-03']!
    expect(merged).toMatchObject({
      flexEndHc: 0,
      vacationRemainingHc: 12000,
      printed: '2026-11-27',
      vacationPrinted: '2019-03-22'
    })
    // The same files again change nothing.
    const again = { '2019-03': merged }
    expect(mergeSapBalances(again, [reprint])).toBe(again)
  })

  it("counts a late reprint's stored remaining vacation of 0,00 as unknown when loading", () => {
    const stored = { ...march, vacationRemainingHc: 0, printed: '2026-11-27' }
    expect(cleanSapBalances({ '2019-03': stored })['2019-03']!.vacationRemainingHc).toBeNull()
    const inTime = { ...march, vacationRemainingHc: 0, printed: '2019-09-30' }
    expect(cleanSapBalances({ '2019-03': inTime })['2019-03']!.vacationRemainingHc).toBe(0)
  })

  it('drops damaged entries when loading', () => {
    expect(cleanSapBalances(null)).toEqual({})
    expect(cleanSapBalances([march])).toEqual({})
    expect(
      cleanSapBalances({
        '2019-03': march,
        '2019-13': march,
        '2019-04': { ...march, flexEndHc: 1.5 },
        '2019-05': { ...march, month: 'x', printed: 'gestern' }
      })
    ).toEqual({ '2019-03': march, '2019-05': { ...march, month: '2019-05', printed: null } })
  })
})
