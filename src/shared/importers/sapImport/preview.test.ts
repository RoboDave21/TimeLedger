import { describe, expect, it } from 'vitest'
import { planSapImport } from './plan'
import { buildPreview } from './preview'
import { existingData, importFiles, TODAY } from './sapImportTestData'
import { importSource } from './source'

const SAP_START = { vacationYearStart: { month: 9, day: 1 } }
const plan = planSapImport(existingData(), importFiles(), TODAY, SAP_START)
const preview = plan.preview
const month = (m: string) => preview.years.flatMap((y) => y.months).find((x) => x.month === m)!

describe('preview of the import of old SAP statements', () => {
  it('counts per month, year and in total', () => {
    expect(preview).toMatchObject({ fileCount: 9, firstMonth: '2019-03', lastMonth: '2020-09' })
    expect(preview.years.map((y) => [y.year, y.months.length])).toEqual([
      ['2019', 10],
      ['2020', 9]
    ])
    expect(preview.daysToWrite).toBe(20)
    expect(preview.totals).toMatchObject({
      timesDays: 13,
      absenceDays: { training: 2, shortTime: 1, vacation: 3, otherPaid: 1 },
      existingDays: 3,
      existingDiffer: 1,
      skipped: { provisional: 2, warning: 1, unknownLabel: 1, noLabel: 0 },
      ruleDiffDays: 2
    })
    expect(month('2019-03')).toMatchObject({ state: 'imported', duplicate: true, timesDays: 6 })
    expect(month('2019-05').state).toBe('missing')
    expect(month('2020-09')).toMatchObject({ state: 'existing', existingDiffer: 1 })
    expect(month('2019-04').ruleDiffs.map((r) => r.reason.kind)).toEqual(['frameEnd', 'coreTime'])
  })

  it('names the flextime step of each month and the vacation year in September', () => {
    expect(month('2019-04').flex?.corrections.map((c) => c.reason)).toEqual(['resetTo40'])
    expect(month('2019-08').flex).toMatchObject({ payoutHc: 1000, skipped: true })
    expect(month('2019-09').vacationYear).toMatchObject({ startYear: 2019, extraHc: 1200 })
    expect(preview.flextimeStart).toEqual({
      old: { date: '2020-09-01', balanceHc: 600 },
      new: { date: '2019-03-01', balanceHc: 1200 }
    })
    expect(preview.flexCorrections).toEqual({
      resetTo40: 1,
      missingMonth: 2,
      recalculation: 1,
      transfer: 1,
      junction: 1
    })
    expect(preview).toMatchObject({ payoutAmounts: [1000, 1500], payoutSkips: 2, junctionHc: 100 })
    expect(preview.holidays).toEqual({ added: 1, removed: 0, removedDates: [], yearsWritten: 1 })
    expect(preview.vacation).toMatchObject({
      yearsSet: 2,
      extraCount: 1,
      extraHc: 1200,
      protectedWithDifferences: 1,
      otherEntitlementYears: []
    })
  })

  it('counts days with passive travel as business-trip days, each day once', () => {
    // Four days on a business trip; one of them (2019-03-20) with passive travel too.
    expect(preview.totals.labelDays).toMatchObject({ businessTrip: 4, passiveTravel: 1 })
    // A day with only passive travel is a business-trip day too.
    const days = plan.days.map((d) =>
      d.kind === 'times' && d.date === '2019-03-20'
        ? { ...d, labels: ['passiveTravel' as const] }
        : d
    )
    const onlyPassive = buildPreview({ ...plan, days }, importSource(importFiles()), 9)
    expect(onlyPassive.totals.labelDays).toMatchObject({ businessTrip: 4, passiveTravel: 1 })
  })
})
