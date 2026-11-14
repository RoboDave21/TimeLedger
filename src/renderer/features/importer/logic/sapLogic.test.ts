import { describe, expect, it } from 'vitest'
import type { DayCheck, PeriodCheck } from '@shared/importers'
import { sapPeriodModel } from './sapModel'
import { daySentences, diffText } from './sapText'

describe('SAP check sentences', () => {
  it('says how much SAP credited, in both languages', () => {
    const diff = { kind: 'credited', appHc: 817, sapHc: 792 } as const
    expect(diffText('en', diff)).toBe('SAP credited 0.25 h less')
    expect(diffText('de', diff)).toBe('SAP hat 0,25 h weniger angerechnet')
    expect(diffText('de', { ...diff, sapHc: 867 })).toBe('SAP hat 0,50 h mehr angerechnet')
  })

  it('names an extra interval with its kind and an unknown label as it is', () => {
    const range = { start: 1030, end: 1060 }
    expect(diffText('de', { kind: 'extraInSap', range, sapKind: 'office', label: '' })).toBe(
      'In SAP steht ein weiterer Zeitraum 17:10-17:40'
    )
    expect(
      diffText('en', { kind: 'extraInSap', range, sapKind: 'homeoffice', label: 'Homeoffice' })
    ).toBe('SAP has another interval 17:10-17:40 (Home office)')
    expect(diffText('en', { kind: 'extraInSap', range, sapKind: null, label: 'Dienstreis' })).toBe(
      'SAP has another interval 17:10-17:40 (Dienstreis)'
    )
  })

  it('mentions a transfer that was left out of the flextime change', () => {
    const diff = { kind: 'flextime', appHc: 100, sapHc: 50, transferHc: -1000 } as const
    expect(diffText('en', diff)).toBe(
      'The flextime change is 0.50 h lower in SAP (not counting the transfer of -10.00 h on this day)'
    )
  })

  it('adds SAP core-time note to a day', () => {
    const day = { diffs: [], coreViolationHc: 18 } as unknown as DayCheck
    expect(daySentences('en', day)).toEqual([
      'SAP lists a core-time violation of 0.18 h on this day'
    ])
  })
})

describe('sapPeriodModel', () => {
  const agree = { appHc: 1, sapHc: 1, differs: false }
  const day = (date: string, differs: boolean): DayCheck =>
    ({ date, differs, diffs: [], fix: null, coreViolationHc: 0 }) as unknown as DayCheck
  const check = (days: DayCheck[]): PeriodCheck => ({
    from: '2026-10-01',
    to: '2026-10-31',
    noAppData: false,
    before: null,
    notListed: null,
    days,
    balances: { flexStart: agree, flexEnd: agree, vacation: agree },
    vacationFix: null,
    transfers: [],
    missingPayouts: [],
    coreViolations: []
  })

  it('keeps days that differed when loaded as fixed rows and counts them', () => {
    const m = sapPeriodModel(
      check([day('2026-10-01', false), day('2026-10-02', true), day('2026-10-05', false)]),
      { '2026-10-02': [], '2026-10-05': [{ kind: 'emptyInApp' }] }
    )
    expect(m.rows.map((r) => [r.day.date, r.fixed])).toEqual([
      ['2026-10-02', false],
      ['2026-10-05', true]
    ])
    expect(m.rows[1]!.wasDiffs).toEqual([{ kind: 'emptyInApp' }])
    expect(m.counts).toEqual({ checked: 3, agree: 2, differ: 1, fixed: 1 })
    expect(m.allAgree).toBe(false)
  })

  it('agrees completely only without rows, balance differences and missing transfers', () => {
    expect(sapPeriodModel(check([day('2026-10-01', false)]), {}).allAgree).toBe(true)
    const missing = check([])
    missing.transfers = [
      {
        transfer: { from: '2026-10-05', to: '2026-10-05', code: '0005', text: 'x', hc: -100 },
        byPayout: false,
        correctionId: null
      }
    ]
    expect(sapPeriodModel(missing, {}).allAgree).toBe(false)
    missing.transfers[0]!.byPayout = true
    expect(sapPeriodModel(missing, {}).allAgree).toBe(true)
    missing.transfers[0]!.correctionId = 'a1'
    expect(sapPeriodModel(missing, {}).allAgree).toBe(false)
    missing.transfers = []
    missing.missingPayouts = [{ date: '2026-10-31', hc: 1000, cancelId: null }]
    expect(sapPeriodModel(missing, {}).allAgree).toBe(false)
    missing.missingPayouts[0]!.cancelId = 'a2'
    expect(sapPeriodModel(missing, {}).allAgree).toBe(true)
  })
})
