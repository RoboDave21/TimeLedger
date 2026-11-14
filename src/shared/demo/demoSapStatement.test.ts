import { describe, expect, it } from 'vitest'
import { compareStatement, parseSapStatement } from '../importers'
import { createDemoData } from './demoData'
import { demoSapStatement, demoSapStatementText } from './demoSapStatement'

const TODAY = '2026-11-14'

describe('demo SAP statement', () => {
  const text = demoSapStatementText(TODAY)
  const parsed = parseSapStatement(text)

  it('reads back exactly what was written (round trip of the writer and the parser)', () => {
    expect(parsed.warnings).toEqual([])
    const strip = (s: typeof parsed): unknown =>
      s.periods.map((p) => ({ ...p, days: p.days.map((d) => ({ ...d, lineNo: 0 })) }))
    expect(strip(parsed)).toEqual(strip(demoSapStatement(TODAY)))
    expect(parsed.periods[0]).toMatchObject({ from: '2026-10-01', to: '2026-10-31' })
  })

  it('agrees with the demo data except for the deliberate differences', () => {
    const [check] = compareStatement(createDemoData(TODAY), parsed, TODAY)
    const differing = check!.days.filter((d) => d.differs)
    const found = differing.map((d) => `${d.diffs.map((x) => x.kind).join('+')}:${d.fix?.kind}`)
    expect(found.sort()).toEqual([
      'credited+frameCut:takeValue',
      'extraInSap+credited:takeTimes',
      'intervalKind:takeKinds',
      'intervalKind:takeKinds'
    ])
    // "Ist.o.pRZ" follows SAP's rule: the frame cut agrees except the 0,25 h SAP cuts more.
    const cut = check!.frameCut
    expect(cut.appHc).toBeGreaterThan(0)
    expect(cut.sapHc! - cut.appHc!).toBe(25)
    expect(check!.days.length).toBeGreaterThan(18)
    // The deviating transfer is missing in TimeLedger; the month-end payout is covered by the setting.
    expect(check!.transfers.map((t) => [t.transfer.from, t.byPayout, t.correctionId])).toEqual([
      [expect.any(String), false, null],
      ['2026-10-31', true, null]
    ])
    expect(check!.missingPayouts).toEqual([])
    expect(check!.coreViolations).toHaveLength(1)
    expect(check!.balances.flexStart.differs).toBe(false)
    // One day of carry-over more in SAP: "Adjust carry-over" raises this year's 15 h by 8.5 h.
    expect(check!.balances.vacation.differs).toBe(true)
    expect(check!.vacationFix).toMatchObject({ startYear: 2026, oldHc: 1500, newHc: 2350 })
    const end = check!.balances.flexEnd
    expect(end.sapHc! - end.appHc!).toBe(-500 - 25 + 50)
  })

  it('contains a holiday, a vacation-free month and the fictitious name only in the header', () => {
    expect(text).toContain('Nat.MA nicht anwesend')
    expect(text).toContain('Doe Jane')
    expect(JSON.stringify(parsed)).not.toContain('Doe')
  })
})
