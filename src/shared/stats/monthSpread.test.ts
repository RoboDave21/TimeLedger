import { describe, expect, it } from 'vitest'
import { monthTargetHours } from './monthRows'
import { planMonthSpread, type SpreadWeek } from './monthSpread'

/**
 * The fictitious October 2026 of the design sketch (docs/design/round-y/
 * month-booking.html): five week segments, KW 40 = 1 - 2 Oct (split week).
 */
const WORKED = [1640, 4120, 3985, 4060, 3895]
const REST = [440, 720, 385, 1010, 645]

function weeks(over: Partial<SpreadWeek>[] = []): SpreadWeek[] {
  return WORKED.map((workedHc, i) => ({
    start: ['2026-10-01', '2026-10-05', '2026-10-12', '2026-10-19', '2026-10-26'][i],
    restHc: REST[i],
    workedHc,
    targetHc: workedHc,
    dayCount: i === 0 ? 4 : 7,
    booked: false,
    weekHc: 0,
    ...over[i]
  }))
}

const toOf = (plan: ReturnType<typeof planMonthSpread>): Record<string, number> =>
  'changes' in plan ? Object.fromEntries(plan.changes.map((c) => [c.start, c.toHc])) : {}

describe('planMonthSpread: raising', () => {
  it('spreads by each week free rest, exactly (sketch: 24 h -> 3,30 5,40 2,89 7,57 4,84)', () => {
    const plan = planMonthSpread(weeks(), 0, 2400)
    expect(plan.kind).toBe('raise')
    expect(Object.values(toOf(plan))).toEqual([330, 540, 289, 757, 484])
    if (plan.kind !== 'raise') return
    expect(plan.restAfterHc).toBe(800)
    expect(plan.beyondRestHc).toBe(0)
    expect(plan.basis).toBeNull()
    expect(plan.changes.reduce((s, c) => s + c.toHc - c.fromHc, 0)).toBe(2400)
  })

  it('adds only the difference to what the weeks already have', () => {
    const before = weeks([{ weekHc: 100 }, {}, {}, { weekHc: 200 }])
    const plan = planMonthSpread(before, 300, 500)
    expect(plan.kind).toBe('raise')
    const delta = 'changes' in plan ? plan.changes.map((c) => c.toHc - c.fromHc) : []
    expect(delta.reduce((s, d) => s + d, 0)).toBe(200)
    expect(toOf(plan)['2026-10-01']).toBe(100 + 28) // 200 x 440 / 3200 = 27.5 -> 28
  })

  it('leaves booked weeks out (sketch 3a: KW 40 and 41 booked, 16 h -> 3,02 7,92 5,06)', () => {
    const plan = planMonthSpread(weeks([{ booked: true }, { booked: true }]), 0, 1600)
    expect(plan.kind).toBe('raise')
    expect(toOf(plan)).toEqual({ '2026-10-12': 302, '2026-10-19': 792, '2026-10-26': 506 })
    if (plan.kind === 'raise') expect(plan.skipped).toEqual(['2026-10-01', '2026-10-05'])
  })

  it('beyond the rest: fills every rest, the excess by worked hours (40 h at 32 h rest)', () => {
    const plan = planMonthSpread(weeks(), 0, 4000)
    if (plan.kind !== 'raise') throw new Error(plan.kind)
    expect(plan.beyondRestHc).toBe(800)
    expect(plan.restAfterHc).toBe(0)
    expect(plan.basis).toBe('worked')
    const added = plan.changes.map((c) => c.toHc)
    expect(added.reduce((s, v) => s + v, 0)).toBe(4000)
    added.forEach((hc, i) => expect(hc).toBeGreaterThanOrEqual(REST[i]))
    // 800 x 4120 / 17700 = 186.2 -> KW 41 gets its rest + 186
    expect(added[1]).toBe(720 + 186)
  })

  it('a future month without worked hours spreads by target hours, then by days', () => {
    const empty = weeks().map((w) => ({ ...w, restHc: 0, workedHc: 0 }))
    const byTarget = planMonthSpread(empty, 0, 1000)
    if (byTarget.kind !== 'raise') throw new Error(byTarget.kind)
    expect(byTarget.basis).toBe('target')
    const noTarget = empty.map((w) => ({ ...w, targetHc: 0 }))
    const byDays = planMonthSpread(noTarget, 0, 3200)
    if (byDays.kind !== 'raise') throw new Error(byDays.kind)
    expect(byDays.basis).toBe('days')
    expect(byDays.changes.map((c) => c.toHc)).toEqual([400, 700, 700, 700, 700])
  })

  it('asks first when every week is booked, then spreads over all of them', () => {
    const allBooked = weeks().map((w) => ({ ...w, booked: true }))
    expect(planMonthSpread(allBooked, 0, 2400)).toEqual({ kind: 'needsBooked', direction: 'raise' })
    const plan = planMonthSpread(allBooked, 0, 2400, { includeBooked: true })
    expect(Object.values(toOf(plan))).toEqual([330, 540, 289, 757, 484])
  })

  it('asks first when the open weeks have neither rest nor work (nothing free)', () => {
    const list = weeks().map((w, i) =>
      i < 4 ? { ...w, booked: true } : { ...w, restHc: 0, workedHc: 0 }
    )
    expect(planMonthSpread(list, 0, 500).kind).toBe('needsBooked')
  })

  it('open weeks without rest but with work take it as "too much"', () => {
    const full = weeks().map((w) => ({ ...w, restHc: 0 }))
    const plan = planMonthSpread(full, 0, 500)
    if (plan.kind !== 'raise') throw new Error(plan.kind)
    expect(plan.beyondRestHc).toBe(500)
    expect(plan.basis).toBe('worked')
  })
})

describe('planMonthSpread: lowering', () => {
  const spread = weeks([
    { weekHc: 330 },
    { weekHc: 540 },
    { weekHc: 289 },
    { weekHc: 757 },
    { weekHc: 484 }
  ])

  it('takes back only out of Whole week, in proportion (24 -> 20: KW 40 3,30 -> 2,75)', () => {
    const plan = planMonthSpread(spread, 2400, 2000)
    expect(plan.kind).toBe('lower')
    const to = toOf(plan)
    expect(to['2026-10-01']).toBe(275)
    expect(to['2026-10-05']).toBe(450)
    expect(Object.values(to).reduce((s, v) => s + v, 0)).toBe(2000)
  })

  it('says so when Whole week does not hold enough (day hours stay)', () => {
    const plan = planMonthSpread(weeks([{ weekHc: 600 }]), 1000, 0)
    expect(plan).toEqual({ kind: 'tooLow', weekHc: 600, dayHc: 400 })
  })

  it('down to exactly the day hours is allowed', () => {
    const plan = planMonthSpread(weeks([{ weekHc: 600 }]), 1000, 400)
    expect(toOf(plan)).toEqual({ '2026-10-01': 0 })
  })

  it('leaves booked weeks alone while the open ones hold enough', () => {
    const list = weeks([{ weekHc: 300, booked: true }, { weekHc: 500 }])
    const plan = planMonthSpread(list, 800, 600)
    expect(plan).toEqual({
      kind: 'lower',
      changes: [{ start: '2026-10-05', fromHc: 500, toHc: 300 }],
      skipped: ['2026-10-01']
    })
  })

  it('asks before taking from booked weeks; after a yes the open weeks go first', () => {
    const list = weeks([{ weekHc: 300, booked: true }, { weekHc: 500 }])
    expect(planMonthSpread(list, 800, 100)).toEqual({ kind: 'needsBooked', direction: 'lower' })
    const plan = planMonthSpread(list, 800, 100, { includeBooked: true })
    expect(toOf(plan)).toEqual({ '2026-10-01': 100, '2026-10-05': 0 })
  })
})

describe('planMonthSpread: edges', () => {
  it('nothing to do for the same total', () => {
    expect(planMonthSpread(weeks(), 500, 500)).toEqual({ kind: 'same' })
  })

  it('refuses negative or broken hours', () => {
    expect(() => planMonthSpread(weeks(), 0, -1)).toThrow()
    expect(() => planMonthSpread(weeks(), 0, 1.5)).toThrow()
  })
})

describe('monthTargetHours', () => {
  it('adds day hours of the segment days and Whole week per target, split week this month only', () => {
    const segments = [
      { start: '2026-10-01', dates: ['2026-10-01', '2026-10-02'] },
      { start: '2026-10-05', dates: ['2026-10-05'] }
    ]
    const entries: Record<string, { projectId: string; subPositionId?: string; hc: number }[]> = {
      '2026-09-30': [{ projectId: 'a', hc: 800 }], // the September day of the split week
      '2026-10-01': [{ projectId: 'a', hc: 600 }],
      '2026-10-02': [{ projectId: 'a', subPositionId: 's1', hc: 200 }],
      '2026-10-05': [{ projectId: 'b', hc: 100 }]
    }
    const week: Record<string, { projectId: string; hc: number }[]> = {
      '2026-10-05': [{ projectId: 'a', hc: 330 }]
    }
    const rows = monthTargetHours(
      segments,
      (date) => (entries[date] ? { date, intervals: [], allocations: entries[date] } : undefined),
      (start) => week[start] ?? []
    )
    expect(rows.map((r) => [r.key, r.segmentHc, r.totalHc])).toEqual([
      ['a', [600, 330], 930],
      ['a/s1', [200, 0], 200],
      ['b', [0, 100], 100]
    ])
    expect(rows[0].weekHc).toEqual([0, 330])
  })
})
