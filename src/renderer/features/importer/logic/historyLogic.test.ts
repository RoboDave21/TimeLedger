import { describe, expect, it } from 'vitest'
import { createDemoData, demoSapStatement } from '@shared/demo'
import { flexChain, vacationChain } from '@shared/stats'
import type { Adjustment } from '@shared/types'
import {
  correctionNote,
  differingYears,
  flexSummary,
  isResetCorrection,
  statementHasMonth,
  vacationYearShort
} from './historyModel'

const TODAY = '2026-11-14'
const adj = (note: string, hc = -100): Adjustment => ({ id: note, date: '2026-04-01', hc, note })

describe('corrections in the flextime table', () => {
  it('tells a reset to 40 h by its stored note in either language', () => {
    expect(isResetCorrection(adj('Zurücksetzen auf 40 h'))).toBe(true)
    expect(isResetCorrection(adj(' reset to 40 h '))).toBe(true)
    expect(isResetCorrection(adj('Februar 2025 fehlt'))).toBe(false)
  })

  it('shows the note under the value, not the reset text, with "+n" for more', () => {
    expect(correctionNote([adj('Zurücksetzen auf 40 h')])).toBe('')
    expect(correctionNote([adj('Geschäftsjahr')])).toBe('Geschäftsjahr')
    expect(correctionNote([adj('Februar fehlt'), adj('HR'), adj('')])).toBe('Februar fehlt +1')
  })
})

describe('the demo data (browser preview)', () => {
  const data = createDemoData(TODAY)

  it('has SAP balances with one month without statement and one that differs', () => {
    const chain = flexChain(data, TODAY, isResetCorrection)!
    expect(chain.months.filter((m) => m.sap === null).map((m) => m.month)).toEqual(['2026-07'])
    expect(chain.last).toBe('2026-10')
    const summary = flexSummary(chain)
    expect(summary).toMatchObject({ kind: 'one', first: '2026-01', cause: { month: '2026-10' } })
  })

  it('points to the statement tab only when the month is loaded there', () => {
    const statement = demoSapStatement(TODAY)
    const ready = {
      status: 'ready' as const,
      fileName: null,
      statement,
      initial: {},
      confirmed: []
    }
    expect(statementHasMonth(ready, '2026-10')).toBe(true)
    expect(statementHasMonth(ready, '2026-09')).toBe(false)
    expect(statementHasMonth({ status: 'idle' }, '2026-10')).toBe(false)
  })

  it('has one vacation year whose rest differs (8,50 h, the demo statement)', () => {
    const years = vacationChain(data, TODAY)
    expect(differingYears(years).map((y) => [y.startYear, y.diffHc])).toEqual([[2026, 850]])
  })
})

describe('vacationYearShort', () => {
  it('names a vacation year that starts later than 1 January by both years', () => {
    expect(vacationYearShort(2025, false)).toBe('2025/26')
    expect(vacationYearShort(2025, true)).toBe('2025')
  })
})
