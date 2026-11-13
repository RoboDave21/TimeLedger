import { describe, expect, it } from 'vitest'
import { createDemoData } from '@shared/demo'
import { flextimeBalance } from '@shared/rules'
import { summarizeMonth } from '@shared/stats'
import { projectSeries } from './buckets'
import { NO_CATEGORY } from './categories'
import { buildInsights } from './insightsModel'
import { monthPeriod, yearPeriod } from './period'

const TODAY = '2026-11-13'
const data = createDemoData(TODAY)

/** The figures the Timesheet's month panel shows. */
function panelFigures(month: number) {
  const s = summarizeMonth(data, 2026, month, TODAY)
  return {
    targetHc: s.targetHc,
    workedHc: s.workedHc,
    overtimeHc: s.overtimeHc,
    assignedHc: s.assignedHc,
    restHc: s.restHc,
    sharePct: s.sharePct,
    byProject: s.byProject
  }
}

function modelFigures(month: number) {
  const m = buildInsights(data, monthPeriod(2026, month), TODAY)!
  const s = m.total
  return {
    targetHc: s.targetHc,
    workedHc: s.workedHc,
    overtimeHc: s.overtimeHc,
    assignedHc: s.assignedHc,
    restHc: s.restHc,
    sharePct: s.sharePct,
    byProject: s.byProject
  }
}

describe('buildInsights on the demo data', () => {
  it('agrees with the Timesheet month panel for every month so far', () => {
    for (let month = 1; month <= 11; month++) {
      expect(modelFigures(month)).toEqual(panelFigures(month))
    }
    // Past months: the absence matches too (only planned future absences could differ).
    const october = buildInsights(data, monthPeriod(2026, 10), TODAY)!
    expect(october.total.absenceHc).toBe(summarizeMonth(data, 2026, 10, TODAY).absenceHc)
  })

  it('makes the year the sum of its months, and the buckets the sum of the year', () => {
    const year = buildInsights(data, yearPeriod(2026), TODAY)!
    expect(year.range).toEqual({ from: '2026-01-01', to: TODAY })
    expect(year.bucketKind).toBe('month')
    expect(year.buckets).toHaveLength(11)
    const sum = (f: (m: number) => number) =>
      Array.from({ length: 11 }, (_, i) => f(i + 1)).reduce((a, b) => a + b, 0)
    expect(year.total.workedHc).toBe(sum((m) => modelFigures(m).workedHc))
    expect(year.total.targetHc).toBe(sum((m) => modelFigures(m).targetHc))
    expect(year.total.restHc).toBe(sum((m) => modelFigures(m).restHc))
    expect(year.buckets.reduce((a, b) => a + b.summary.overtimeHc, 0)).toBe(year.total.overtimeHc)
  })

  it('splits the worked hours into categories and rest without losing hours', () => {
    const m = buildInsights(data, yearPeriod(2026), TODAY)!
    const categories = m.categories.reduce((a, c) => a + c.hc, 0)
    expect(categories).toBe(m.total.assignedHc)
    expect(categories + m.total.restHc).toBe(m.total.workedHc + m.total.overAssignedHc)
    expect(m.categories.every((c) => c.categoryId !== NO_CATEGORY)).toBe(true)
  })

  it('lists projects with hours, days and first / last day inside the period', () => {
    const m = buildInsights(data, monthPeriod(2026, 10), TODAY)!
    expect(m.projects.map((p) => p.projectId)).toEqual(m.total.byProject.map((p) => p.projectId))
    for (const p of m.projects) {
      expect(p.days).toBeGreaterThan(0)
      expect(p.first >= '2026-10-01' && p.last <= '2026-10-31').toBe(true)
      expect(p.first <= p.last).toBe(true)
    }
  })

  it('uses weeks for a month and gives the flextime balance at each bucket end', () => {
    const m = buildInsights(data, monthPeriod(2026, 10), TODAY)!
    expect(m.bucketKind).toBe('week')
    expect(m.buckets[0].key).toBe('2026-W40')
    for (const b of m.buckets) {
      expect(b.flextimeEndHc).toBe(flextimeBalance(data, b.range.to, TODAY))
    }
    expect(m.flextimeEndHc).toBe(flextimeBalance(data, '2026-10-31', TODAY))
    expect(m.months).toHaveLength(1)
  })

  it('leaves out a weekend-only week without hours (1 Nov 2026 is a Sunday)', () => {
    const m = buildInsights(data, monthPeriod(2026, 11), TODAY)!
    expect(m.buckets.map((b) => b.key)).toEqual(['2026-W45', '2026-W46'])
  })

  it('gives a project its hours per month', () => {
    const m = buildInsights(data, yearPeriod(2026), TODAY)!
    const top = m.projects[0]
    const series = projectSeries(m.months, top.projectId)
    expect(series).toHaveLength(11)
    expect(series.reduce((a, s) => a + s.hc, 0)).toBe(top.hc)
  })

  it('has nothing to show for a period after today', () => {
    expect(buildInsights(data, yearPeriod(2027), TODAY)).toBeNull()
  })
})
