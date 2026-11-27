import { describe, expect, it } from 'vitest'
import { planSapImport } from '../importers/sapImport'
import { createDemoData } from './demoData'
import { demoSapHistoryFiles } from './demoSapHistory'

const TODAY = '2026-11-14'

describe('demo SAP statements of old years (browser preview example)', () => {
  const files = demoSapHistoryFiles(TODAY)
  const plan = planSapImport(createDemoData(TODAY), files, TODAY, {
    vacationYearStart: { month: 9, day: 1 }
  })
  const p = plan.preview

  it('reads back without warnings: one statement per month, Oct 2023 - Dec 2025', () => {
    expect(files.every((f) => f.statement.warnings.length === 0)).toBe(true)
    const monthly = files.filter((f) => !f.fileName.includes('Nachdruck'))
    expect(monthly.every((f) => f.statement.periods.length === 1)).toBe(true)
    expect([p.firstMonth, p.lastMonth]).toEqual(['2023-10', '2025-12'])
    // 27 monthly files (one missing, one printed twice) and the reprint of Oct - Dec 2023.
    expect(p.fileCount).toBe(28)
    expect(p.missingMonths).toEqual(['2025-02'])
    expect(p.duplicateMonths).toEqual(['2023-10', '2023-11', '2023-12', '2024-05'])
  })

  it('has a late reprint: short-name holidays, the remaining vacation of back then', () => {
    expect(p.vacation.lateReprints).toEqual([{ printed: TODAY, fromYear: 2023, toYear: 2023 }])
    const reprint = files.find((f) => f.fileName.includes('Nachdruck'))!.statement
    const nationalDay = reprint.periods[0]!.days.find((d) => d.date === '2023-10-26')!
    expect(nationalDay).toMatchObject({ dayLabel: 'Nat.', wholeDay: 'holiday' })
    expect(plan.balances.find((b) => b.month === '2023-10')!.vacationRemainingHc).toBeGreaterThan(0)
    expect(plan.holidays.every((h) => h.remove.length === 0)).toBe(true)
  })

  it('has what the preview should show: payouts, a reset, rule differences, planned days', () => {
    expect(p.daysToWrite).toBeGreaterThan(400)
    expect(p.totals.existingDays).toBe(0)
    expect(p.totals.skipped.provisional).toBeGreaterThan(0)
    expect(p.totals.ruleDiffDays).toBeGreaterThan(0)
    expect(p.totals.absenceDays.shortTime).toBeGreaterThan(0)
    // The demo's own rows follow: none until its payout of 10 h from last month.
    expect(p.payoutAmounts).toEqual([500, 1000, 0, 1000])
    expect(p.payoutSkips).toBe(1)
    expect(p.flexCorrections.resetTo40).toBe(1)
    expect(p.flexCorrections.missingMonth).toBe(1)
    expect(p.flexCorrections.recalculation).toBe(1)
    expect(p.flextimeStart?.new).toEqual({ date: '2023-10-01', balanceHc: 1240 })
    expect(p.vacation.yearStartChange).not.toBeNull()
    expect(p.vacation.extraCount).toBe(1)
  })
})
