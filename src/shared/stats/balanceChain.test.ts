import { describe, expect, it } from 'vitest'
import { endOfMonth } from '../calendar/dates'
import { dayEntry, iv, testData, withDays } from '../demo/fixtures'
import { flextimeBalance } from '../rules/flextime'
import { vacationRemainingAt, vacationSummary } from '../rules/vacation'
import type { Adjustment, AppData, Hc, SapMonthBalance } from '../types'
import { flexChain } from './flexChain'
import { compareMonths, sapMonthEnd } from './flexChainSap'
import { vacationChain } from './vacationChain'

const TODAY = '2026-11-20'
const isReset = (a: Adjustment): boolean => a.note === 'RESET'
const MONTHS = ['2025-11', '2025-12', '2026-01', '2026-02', '2026-03', '2026-04', '2026-05']

function sample(): AppData {
  const data = testData(TODAY, [2025, 2026])
  data.settings.flextime = {
    startBalanceHc: 1000,
    startDate: '2025-11-01',
    payouts: [{ fromMonth: '2026-01', hcPerMonth: 1000 }],
    payoutSkips: ['2026-03']
  }
  data.adjustments.flextime = [
    { id: 'r', date: '2026-04-01', hc: -500, note: 'RESET' },
    { id: 'o', date: '2026-02-15', hc: 200, note: 'March missing' }
  ]
  return withDays(data, [
    dayEntry('2025-10-30', [iv('07:00', '17:00')]), // before the flextime start
    dayEntry('2025-11-10', [iv('07:00', '17:00')]),
    dayEntry('2026-01-12', [iv('07:00', '17:30')]),
    dayEntry('2026-02-09', [], { absence: { type: 'flextime' } }),
    dayEntry('2026-04-14', [iv('06:30', '17:00')]),
    dayEntry('2026-05-12', [iv('07:00', '16:30')])
  ])
}

const balanceAt = (data: AppData, month: string): Hc =>
  flextimeBalance(data, endOfMonth(`${month}-01`), TODAY)

/** SAP agrees with TimeLedger in every month (payout printed). */
function sapAgreeing(data: AppData, months = MONTHS): Record<string, SapMonthBalance> {
  const out: Record<string, SapMonthBalance> = {}
  let start = data.settings.flextime.startBalanceHc
  for (const month of months) {
    const end = balanceAt(data, month)
    out[month] = {
      month,
      flexStartHc: start,
      flexEndHc: end,
      vacationRemainingHc: null,
      printed: null
    }
    start = end
  }
  return out
}

describe('flexChain', () => {
  it('is null without SAP balances', () => {
    expect(flexChain(sample(), TODAY, isReset)).toBeNull()
  })

  it('adds up to the balance of every month end, with resets and other corrections apart', () => {
    const data = sample()
    data.sapBalances = sapAgreeing(data)
    const chain = flexChain(data, TODAY, isReset)!
    expect(chain.months.map((m) => m.month)).toEqual(MONTHS)
    let start = 1000
    for (const m of chain.months) {
      expect(m.startHc).toBe(start)
      expect(m.startHc + m.daysHc - m.payoutHc + m.resetHc + m.otherHc).toBe(m.endHc)
      expect(m.endHc).toBe(balanceAt(data, m.month))
      start = m.endHc
    }
    const byMonth = new Map(chain.months.map((m) => [m.month, m]))
    expect(byMonth.get('2026-04')!.resetHc).toBe(-500)
    expect(byMonth.get('2026-02')!.otherHc).toBe(200)
    expect(byMonth.get('2026-02')!.others.map((a) => a.note)).toEqual(['March missing'])
    expect(byMonth.get('2026-01')!.payoutHc).toBe(1000)
    expect(byMonth.get('2026-03')).toMatchObject({ payoutHc: 0, payoutSkipped: true })
    expect(byMonth.get('2025-12')).toMatchObject({ payoutHc: 0, payoutSkipped: false })
    expect(chain.months.every((m) => m.diffHc === 0)).toBe(true)
    expect(chain.causes).toEqual([])
  })

  it('groups calendar years whose sums give the year end', () => {
    const data = sample()
    data.sapBalances = sapAgreeing(data)
    const [y2025, y2026] = flexChain(data, TODAY, isReset)!.years
    expect(y2025!.year).toBe(2025)
    expect(y2025!.months).toHaveLength(2)
    expect(y2026!.startHc).toBe(y2025!.endHc)
    for (const y of [y2025!, y2026!])
      expect(y.startHc + y.daysHc - y.payoutHc + y.resetHc + y.otherHc).toBe(y.endHc)
    expect(y2026!.last?.month).toBe('2026-05')
    expect(y2026!.differingMonths).toBe(0)
  })

  it('keeps a month without statement in the chain, with nothing to compare', () => {
    const data = sample()
    const sap = sapAgreeing(data)
    delete sap['2026-03']
    data.sapBalances = sap
    const march = flexChain(data, TODAY, isReset)!.months.find((m) => m.month === '2026-03')!
    expect(march).toMatchObject({ sap: null, sapEndHc: null, diffHc: null })
    expect(march.endHc).toBe(balanceAt(data, '2026-03'))
  })

  it('names the month a difference arose in; later months carry it without a new step', () => {
    const data = sample()
    const sap = sapAgreeing(data)
    for (const m of ['2026-02', '2026-03', '2026-04', '2026-05']) {
      if (m !== '2026-02') sap[m]!.flexStartHc! += 25
      sap[m]!.flexEndHc! += 25
    }
    data.sapBalances = sap
    const chain = flexChain(data, TODAY, isReset)!
    const diffs = chain.months.map((m) => m.diffHc)
    expect(diffs).toEqual([0, 0, 0, 25, 25, 25, 25])
    expect(chain.causes).toEqual([{ month: '2026-02', stepHc: 25 }])
    expect(chain.years[1]!.differingMonths).toBe(4)
  })

  it('leaves out stored months before the flextime start', () => {
    const data = sample()
    data.sapBalances = sapAgreeing(data)
    data.sapBalances['2025-09'] = {
      month: '2025-09',
      flexStartHc: 0,
      flexEndHc: 0,
      vacationRemainingHc: null,
      printed: null
    }
    expect(flexChain(data, TODAY, isReset)!.first).toBe('2025-11')
  })
})

describe('sapMonthEnd', () => {
  it('meets a payout SAP does not print: printed end before it, next start after it', () => {
    const data = sample()
    const sap = sapAgreeing(data)
    // January: SAP prints the end before the payout, February starts after it.
    sap['2026-01']!.flexEndHc! += 1000
    data.sapBalances = sap
    const chain = flexChain(data, TODAY, isReset)!
    const jan = chain.months.find((m) => m.month === '2026-01')!
    expect(jan.diffHc).toBe(0)
    expect(jan.sapEndHc).toBe(jan.endHc)
  })

  it('takes the printed end less the payout in the last month and at a reset', () => {
    const data = sample()
    data.adjustments.flextime.push({ id: 'r2', date: '2026-05-01', hc: -300, note: 'RESET' })
    const sap = sapAgreeing(data)
    sap['2026-05']!.flexEndHc! += 1000 // last month: payout not printed
    // SAP resets at the month change; TimeLedger books it on the 1st of the next month.
    sap['2026-04']!.flexStartHc! -= 500 // March had no payout (skipped)
    sap['2026-04']!.flexEndHc! += 1000 // April's payout not printed ...
    sap['2026-05']!.flexStartHc! -= 300 // ... and the reset at the change to May
    data.sapBalances = sap
    const chain = flexChain(data, TODAY, isReset)!
    expect(chain.months.map((m) => m.diffHc)).toEqual([0, 0, 0, 0, 0, 0, 0])
    const april = chain.months.find((m) => m.month === '2026-04')!
    expect(sapMonthEnd(april, sap)).toBe(april.endHc)
  })

  it('shows a payout TimeLedger took that SAP did not make in that month', () => {
    const data = sample()
    const sap = sapAgreeing(data)
    for (const m of ['2026-01', '2026-02', '2026-03', '2026-04', '2026-05']) {
      if (m !== '2026-01') sap[m]!.flexStartHc! += 1000
      sap[m]!.flexEndHc! += 1000
    }
    data.sapBalances = sap
    const chain = flexChain(data, TODAY, isReset)!
    expect(chain.causes).toEqual([{ month: '2026-01', stepHc: 1000 }])
  })
})

describe('SAP month end and next opening that disagree (review finding, W3)', () => {
  const feb: SapMonthBalance = {
    month: '2026-02',
    printed: '2026-03-01',
    flexStartHc: 0,
    flexEndHc: 1200,
    vacationRemainingHc: null
  }
  const mar: SapMonthBalance = { ...feb, month: '2026-03', flexStartHc: 1000 }
  const month = (endHc: Hc, payoutHc = 0) => ({
    month: '2026-02',
    startHc: 0,
    daysHc: endHc + payoutHc,
    payoutHc,
    payoutSkipped: false,
    resetHc: 0,
    otherHc: 0,
    resets: [],
    others: [],
    endHc,
    sap: feb,
    sapEndHc: null,
    diffHc: null,
    stepHc: 0
  })

  it('without a known payout: both figures shown, the month unclear, nothing picked', () => {
    for (const endHc of [1000, 1200]) {
      const [m] = compareMonths([month(endHc)], { '2026-02': feb, '2026-03': mar })
      expect(m).toMatchObject({
        sapEndHc: null,
        diffHc: null,
        sapUnclear: { printedHc: 1200, nextStartHc: 1000 }
      })
    }
  })

  it("TimeLedger's payout of the same amount explains the step", () => {
    const [m] = compareMonths([month(1000, 200)], { '2026-02': feb, '2026-03': mar })
    expect(m).toMatchObject({ sapEndHc: 1000, diffHc: 0 })
    expect(m!.sapUnclear).toBeUndefined()
  })

  it("TimeLedger's correction on the next month's 1st explains it", () => {
    const next = {
      ...month(1000),
      month: '2026-03',
      resets: [{ id: 'r', date: '2026-03-01', hc: -200, note: 'RESET' }],
      resetHc: -200,
      sap: mar
    }
    const [m] = compareMonths([month(1200), next], { '2026-02': feb, '2026-03': mar })
    expect(m).toMatchObject({ sapEndHc: 1200, diffHc: 0 })
  })
})

describe('vacationChain', () => {
  function vacationSample(): AppData {
    const data = sample()
    data.settings.vacation = {
      entitlementHcPerYear: 19250,
      carryOverHcByYear: { '2025': 4000, '2026': 2000 },
      yearStart: { month: 9, day: 1 }
    }
    data.adjustments.vacation = [{ id: 'v', date: '2025-09-01', hc: 1200, note: 'laut SAP' }]
    return withDays(data, [
      dayEntry('2025-12-22', [], { absence: { type: 'vacation' } }),
      dayEntry('2026-07-06', [], { absence: { type: 'vacation' } }),
      dayEntry('2026-09-14', [], { absence: { type: 'vacation' } }),
      dayEntry('2026-12-01', [], { absence: { type: 'vacation' } }) // planned
    ])
  }
  const sapVacation = (month: string, hc: Hc): SapMonthBalance => ({
    month,
    flexStartHc: null,
    flexEndHc: null,
    vacationRemainingHc: hc,
    printed: null
  })

  it('compares a complete year at its end and the running one at the latest statement', () => {
    const data = vacationSample()
    const aug = vacationRemainingAt(data, '2026-08-31', TODAY)
    const oct = vacationRemainingAt(data, '2026-10-31', TODAY)
    data.sapBalances = {
      '2025-10': sapVacation('2025-10', 0),
      '2026-08': sapVacation('2026-08', aug),
      '2026-10': sapVacation('2026-10', oct + 850)
    }
    const [past, running] = vacationChain(data, TODAY)
    expect(past).toMatchObject({
      startYear: 2025,
      sapFrom: '2025-10',
      sapMonth: '2026-08',
      compareDate: '2026-08-31',
      running: false,
      carryOverHc: 4000,
      adjustmentHc: 1200,
      diffHc: 0
    })
    expect(past!.restHc).toBe(vacationSummary(data, 2025, TODAY).remainingHc)
    expect(past!.takenHc).toBe(vacationSummary(data, 2025, TODAY).takenHc)
    expect(running).toMatchObject({
      startYear: 2026,
      sapFrom: '2026-10',
      sapMonth: '2026-10',
      compareDate: '2026-10-31',
      running: true,
      diffHc: 850,
      sapRestHc: oct + 850
    })
    for (const y of [past!, running!])
      expect(y.carryOverHc + y.entitlementHc + y.adjustmentHc - y.takenHc).toBe(y.restHc)
  })

  it('is empty when SAP has no remaining vacation', () => {
    expect(vacationChain(vacationSample(), TODAY)).toEqual([])
  })
})
