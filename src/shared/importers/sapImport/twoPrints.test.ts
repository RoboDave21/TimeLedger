import { describe, expect, it } from 'vitest'
import { defaultAppData } from '../../defaults'
import { demoSapStatement } from '../../demo'
import { writeSapStatement } from '../../demo/statementWriter'
import type { SapStatement, StatementPeriod } from '../../types'
import { sapImportProblems } from '../problems/fromSapImport'
import { parseSapStatement } from '../sapStatement/parse'
import { REPRINT_FIXTURE, THEN_FIXTURE } from '../sapStatement/reprintFixture'
import { withBalancesOfOtherPrints } from '../sapStatement/reprints'
import { planSapImport } from './plan'
import { mergeSapBalances } from './sapBalances'

/**
 * One month in two prints (review findings of 0.5.2, package W3): a real
 * 0,00 of the newer print wins, a print cut off before its day table never
 * wins, and the problems of the kept print stay in the list. Fictitious.
 */

const TODAY = '2026-11-27'
const HEADER = { printed: '', name: 'Muster', personnelNo: '00001234', costCenter: '4711' }

function print(printed: string, balances: Partial<StatementPeriod>): StatementPeriod {
  const statement: SapStatement = {
    periods: [
      {
        from: '2026-10-01',
        to: '2026-10-31',
        printed: '',
        days: [],
        flexStartHc: 500,
        flexEndHc: 250,
        vacationRemainingHc: 850,
        transfers: [],
        wageTypes: [],
        ...balances
      }
    ],
    warnings: []
  }
  const dots = `${printed.slice(8)}.${printed.slice(5, 7)}.${printed.slice(0, 4)}`
  return parseSapStatement(writeSapStatement(statement, { ...HEADER, printed: dots })).periods[0]!
}

describe('a real 0,00 in a newer print', () => {
  it('wins for flextime and vacation (prints a week apart)', () => {
    const older = print('2026-11-02', {})
    const newer = print('2026-11-10', { flexEndHc: 0, vacationRemainingHc: 0 })
    expect(withBalancesOfOtherPrints(newer, [older])).toMatchObject({
      flexEndHc: 0,
      vacationRemainingHc: 0
    })
    const month = '2026-10'
    const stored = {
      [month]: {
        month,
        printed: '2026-11-01',
        flexStartHc: 100,
        flexEndHc: 200,
        vacationRemainingHc: 300
      }
    }
    const later = {
      month,
      printed: '2026-11-02',
      flexStartHc: 0,
      flexEndHc: 0,
      vacationRemainingHc: 0
    }
    expect(mergeSapBalances(stored, [later])[month]).toEqual(later)
  })

  it("a late reprint's vacation 0,00 still counts as unknown", () => {
    const reprint = parseSapStatement(REPRINT_FIXTURE).periods[0]!
    expect(reprint).toMatchObject({ vacationRemainingHc: null, vacationNotReprinted: true })
  })
})

describe('a print cut off before its day table', () => {
  const statement = demoSapStatement(TODAY)
  const header = { ...HEADER, printed: '01.11.2026' }
  const good = {
    fileName: 'first.txt',
    statement: parseSapStatement(writeSapStatement(statement, header))
  }
  const cut = writeSapStatement(statement, { ...header, printed: '02.11.2026' }).split(
    /Einzelergebnisse/
  )[0]!
  const short = { fileName: 'second.txt', statement: parseSapStatement(cut) }

  it('never wins over the complete print, however new', () => {
    const data = defaultAppData(TODAY)
    const alone = planSapImport(data, [good], TODAY)
    const both = planSapImport(data, [good, short], TODAY)
    expect(alone.days.length).toBeGreaterThan(10)
    expect(both.days).toEqual(alone.days)
    expect(both.duplicates).toMatchObject([{ kept: 1, reason: 'withDays' }])
  })

  it('is in the problem list', () => {
    const plan = planSapImport(defaultAppData(TODAY), [good, short], TODAY)
    const problems = sapImportProblems([good, short], [], plan)
    expect(problems.filter((p) => p.file === 'second.txt').map((p) => p.reason)).toEqual([
      'noDayTable',
      'periodInOtherFile'
    ])
  })
})

describe('problems of a month in two prints', () => {
  it('the kept print keeps its unknown labels in the problem list', () => {
    const files = [
      { fileName: '2019-01_then.txt', statement: parseSapStatement(THEN_FIXTURE) },
      { fileName: '2019_reprint.txt', statement: parseSapStatement(REPRINT_FIXTURE) }
    ]
    const data = defaultAppData(TODAY)
    const single = sapImportProblems([files[1]!], [], planSapImport(data, [files[1]!], TODAY))
    const both = sapImportProblems(files, [], planSapImport(data, files, TODAY))
    const unknown = (list: typeof single) =>
      list.filter((p) => p.reason === 'unknownLabel').map((p) => [p.file, p.date])
    expect(unknown(single)).toContainEqual(['2019_reprint.txt', '2019-01-14'])
    expect(unknown(both)).toEqual(unknown(single))
  })
})
