import { describe, expect, it } from 'vitest'
import { defaultAppData } from '../../defaults'
import { writeSapStatement } from '../../demo/statementWriter'
import type { StatementPeriod } from '../../types'
import { parseSapStatement } from '../sapStatement/parse'
import { applySapImport } from './apply'
import { planSapImport } from './plan'

/**
 * What the import of old years must not change by itself (review findings
 * of 0.5.2, package W3): a correction already stored on the 1st of a month,
 * and the user's vacation year start. Fictitious statements.
 */

const TODAY = '2026-11-27'
const HEADER = {
  printed: '05.03.2025',
  name: 'Muster',
  personnelNo: '00001234',
  costCenter: '4711'
}

function file(from: string, to: string, flexStartHc: number, flexEndHc: number, vacation: number) {
  const period: StatementPeriod = {
    from,
    to,
    printed: '',
    days: [],
    flexStartHc,
    flexEndHc,
    vacationRemainingHc: vacation,
    transfers: [],
    wageTypes: []
  }
  const statement = parseSapStatement(
    writeSapStatement({ periods: [period], warnings: [] }, HEADER)
  )
  return { fileName: `${from.slice(0, 7)}.txt`, statement }
}

const TEXTS = {
  flexNote: () => '',
  vacationExtraNote: () => '',
  holidayName: () => '',
  sapLabelNote: (l: string) => l
}

describe('a flextime correction already on the 1st of a month', () => {
  it('is used before the gap: no second reset, no opposite "recalculation" next month', () => {
    const data = defaultAppData(TODAY)
    data.settings.flextime.startDate = '2026-01-01'
    data.adjustments.flextime.push({ id: 'adj-1', date: '2025-01-01', hc: -2500, note: 'Reset' })
    const files = [
      file('2024-12-01', '2024-12-31', 6500, 6500, 10000),
      file('2025-01-01', '2025-01-31', 4000, 4000, 10000),
      file('2025-02-01', '2025-02-28', 4000, 4000, 10000)
    ]
    const plan = planSapImport(data, files, TODAY)
    const on = (date: string) => plan.flextime!.corrections.filter((c) => c.date === date)
    expect(on('2025-01-01')).toEqual([])
    expect(on('2025-02-01')).toEqual([])
  })
})

describe('the vacation year start', () => {
  const data = () => {
    const d = defaultAppData(TODAY)
    d.settings.vacation.yearStart = { month: 1, day: 1 }
    d.settings.vacation.carryOverHcByYear = { '2025': 4000 }
    return d
  }
  // SAP grants on 1 September: the remaining vacation rises there.
  const files = [
    file('2023-07-01', '2023-07-31', 0, 0, 3000),
    file('2023-08-01', '2023-08-31', 0, 0, 2000),
    file('2023-09-01', '2023-09-30', 0, 0, 21000),
    file('2023-10-01', '2023-10-31', 0, 0, 20000)
  ]

  it("keeps the user's setting and only names SAP's start", () => {
    const plan = planSapImport(data(), files, TODAY)
    expect(plan.vacation.yearStart).toBeNull()
    expect(plan.vacation.suggestedStart).toEqual({ month: 9, day: 1 })
    expect(plan.preview.vacation.yearStartChange).toBeNull()
    const after = applySapImport(data(), plan, TEXTS)
    expect(after.settings.vacation.yearStart).toEqual({ month: 1, day: 1 })
    expect(after.settings.vacation.carryOverHcByYear['2025']).toBe(4000)
  })

  it('changes it only when the user confirms', () => {
    const plan = planSapImport(data(), files, TODAY, { vacationYearStart: { month: 9, day: 1 } })
    expect(plan.vacation.yearStart).toEqual({
      old: { month: 1, day: 1 },
      new: { month: 9, day: 1 }
    })
    const after = applySapImport(data(), plan, TEXTS)
    expect(after.settings.vacation.yearStart).toEqual({ month: 9, day: 1 })
  })

  it('suggests nothing when SAP shows the same start as the setting', () => {
    const d = data()
    d.settings.vacation.yearStart = { month: 9, day: 1 }
    expect(planSapImport(d, files, TODAY).vacation.suggestedStart).toBeNull()
  })
})
