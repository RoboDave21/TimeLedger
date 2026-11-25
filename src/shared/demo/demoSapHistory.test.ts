import { describe, expect, it } from 'vitest'
import { planSapImport } from '../importers/sapImport'
import { createDemoData } from './demoData'
import { demoSapHistoryFiles } from './demoSapHistory'

const TODAY = '2026-11-14'

describe('demo SAP statements of old years (browser preview example)', () => {
  const files = demoSapHistoryFiles(TODAY)
  const plan = planSapImport(createDemoData(TODAY), files, TODAY)
  const p = plan.preview

  it('reads back without warnings: one statement per month, Oct 2023 - Dec 2025', () => {
    expect(files.every((f) => f.statement.warnings.length === 0)).toBe(true)
    expect(files.every((f) => f.statement.periods.length === 1)).toBe(true)
    expect([p.firstMonth, p.lastMonth]).toEqual(['2023-10', '2025-12'])
    // 27 months, one missing, one printed twice.
    expect(p.fileCount).toBe(27)
    expect(p.missingMonths).toEqual(['2025-02'])
    expect(p.duplicateMonths).toEqual(['2024-05'])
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
