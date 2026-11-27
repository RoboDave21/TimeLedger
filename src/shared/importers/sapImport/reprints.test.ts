import { describe, expect, it } from 'vitest'
import { testData } from '../../demo'
import type { SapStatementFile } from '../../types'
import { sapImportProblems } from '../problems/fromSapImport'
import { parseSapStatement } from '../sapStatement/parse'
import { REPRINT_FIXTURE, THEN_FIXTURE } from '../sapStatement/reprintFixture'
import { applySapImport } from './apply'
import { planSapImport } from './plan'
import type { SapImportTexts } from './types'

/**
 * Newer prints of old months in the import (fictitious statements of
 * `sapStatement/reprintFixture.ts`): short-name holidays, whole-day labels
 * kept as notes, the remaining vacation of late reprints, company days.
 */

const TODAY = '2026-11-27'
const files: SapStatementFile[] = [
  { fileName: 'then.txt', statement: parseSapStatement(THEN_FIXTURE) },
  { fileName: 'reprint 2019.txt', statement: parseSapStatement(REPRINT_FIXTURE) }
]
const texts: SapImportTexts = {
  flexNote: (c) => c.reason,
  vacationExtraNote: () => 'laut SAP',
  holidayName: (_date, label) => `Feiertag (${label})`,
  sapLabelNote: (label) => `SAP: ${label}`
}
const empty = testData(TODAY, [])
const plan = planSapImport(empty, files, TODAY)
const outcome = (date: string) => plan.days.find((d) => d.date === date)

describe('import of newer prints of old months', () => {
  it('keeps the reprint for January, with the remaining vacation of the print back then', () => {
    expect(plan.duplicates).toMatchObject([{ from: '2019-01-01', reason: 'laterPrint' }])
    const jan = plan.balances.find((b) => b.month === '2019-01')!
    expect(jan).toMatchObject({
      vacationRemainingHc: 15200,
      printed: '2026-11-27',
      vacationPrinted: '2019-02-05'
    })
    expect(plan.preview.vacation.lateReprints).toEqual([
      { printed: '2026-11-27', fromYear: 2019, toYear: 2019 }
    ])
    // The problem list says the print of back then still gives the remaining vacation.
    const twice = sapImportProblems(files, [], plan).filter((p) => p.reason === 'periodInOtherFile')
    expect(twice).toMatchObject([{ file: 'then.txt', consequence: 'onlyVacationUsed' }])
  })

  it('a reprint alone leaves the remaining vacation unknown, never 0', () => {
    const alone = planSapImport(empty, [files[1]!], TODAY)
    expect(alone.balances[0]!.vacationRemainingHc).toBeNull()
    expect(alone.preview.vacation.lateReprints).toHaveLength(1)
  })

  it('short-name holidays stay holidays and keep their place in the list', () => {
    expect(outcome('2019-01-01')).toMatchObject({ kind: 'free' })
    expect(outcome('2019-01-06')).toMatchObject({ kind: 'free' })
    for (const d of ['24', '25', '26', '31'])
      expect(outcome(`2018-12-${d}`)).toMatchObject({ kind: 'free' })
    expect(plan.holidays.every((h) => h.add.length === 0 && h.remove.length === 0)).toBe(true)
    const after = applySapImport(empty, plan, texts)
    const listed = (date: string, year: string) =>
      after.holidays[year]!.some((h) => h.date === date)
    expect(listed('2019-01-01', '2019')).toBe(true)
    expect(listed('2018-12-24', '2018')).toBe(true)
  })

  it('whole days SAP credits keep its label as their note; training stays training', () => {
    expect(outcome('2019-01-07')).toMatchObject({
      kind: 'absence',
      type: 'otherPaid',
      sapLabel: 'Präsenz-/Zivildienst'
    })
    expect(outcome('2019-01-08')).toMatchObject({ sapLabel: 'Absonderung Corona' })
    expect(outcome('2019-01-10')).toMatchObject({ sapLabel: 'Sonstige KV-Freistellung' })
    expect(outcome('2019-01-11')).toMatchObject({ type: 'otherPaid', sapLabel: 'Corona ohn' })
    expect(outcome('2019-01-09')).toMatchObject({ kind: 'absence', type: 'training' })
    expect(outcome('2019-01-14')).toMatchObject({ kind: 'skipped', reason: 'unknownLabel' })
    const after = applySapImport(empty, plan, texts)
    expect(after.days['2019']!['2019-01-07']!.note).toBe('SAP: Präsenz-/Zivildienst')
    expect(after.days['2019']!['2019-01-09']!.note).toBeUndefined()
  })

  it('removes a company day SAP shows as a working day, never a statutory holiday', () => {
    const worked = THEN_FIXTURE.replace(
      /      24  Hlga {28}8,50   8,50   0,00/,
      '      24  Mo          07:30 15:30  8,00   8,50   8,00   0,50-'
    ).replace(
      /      26  2\.We {28}8,50   8,50   0,00/,
      '      26  Mi          07:30 15:30  8,00   8,50   8,00   0,50-'
    )
    const statement = parseSapStatement(worked)
    expect(statement.periods[0]!.days.find((d) => d.date === '2018-12-24')!.stampings).toHaveLength(
      1
    )
    const p = planSapImport(empty, [{ fileName: 'worked.txt', statement }], TODAY)
    const y2018 = p.holidays.find((h) => h.year === 2018)!
    expect(y2018.remove).toEqual(['2018-12-24'])
    expect(p.preview.holidays.removedDates).toEqual(['2018-12-24'])
  })
})
