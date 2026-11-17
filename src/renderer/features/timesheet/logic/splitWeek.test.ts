import { describe, expect, it } from 'vitest'
import { otherSegmentOf, weekSegmentOf } from '@shared/calendar'
import { dayEntry, iv, testData, withDays } from '@shared/demo'
import { computeRange } from '@shared/rules'
import { fillDayAmount } from '@shared/stats'
import { partRestHc, restCapsHc } from './splitWeek'

// Week 40 of 2026: Mon 28 Sep - Sun 4 Oct. October shows it as 1 - 4 Oct and
// also shows 28 - 30 Sep (they count in September).
const TODAY = '2026-10-02'

function setup() {
  const data = withDays(testData(TODAY), [
    dayEntry('2026-09-28', [iv('08:00', '12:00')]),
    dayEntry('2026-09-29', [iv('08:00', '12:00')]),
    dayEntry('2026-09-30', [iv('08:00', '12:00')], {
      allocations: [{ projectId: 'a', hc: 100 }]
    }),
    dayEntry('2026-10-01', [iv('08:00', '12:00')])
  ])
  // September's part: 12 h worked, 1 h on days + 9 h week-level = rest 2 h.
  data.weekAllocations = { '2026-09-28': [{ projectId: 'b', hc: 900 }] }
  const days = computeRange(data, { from: '2026-09-28', to: '2026-10-04' }, TODAY)
  const entries = days.map((d) => data.days['2026']?.[d.date])
  return { data, days, entries }
}

describe("split week: fill the rest of the other month's days", () => {
  it('uses the rest of the part the day belongs to', () => {
    const { data, days, entries } = setup()
    const october = weekSegmentOf('2026-10-01')
    const september = otherSegmentOf(october)!
    expect(september.range.from).toBe('2026-09-28')
    const septemberRest = partRestHc(september, days, entries, data.weekAllocations['2026-09-28'])
    const octoberRest = partRestHc(october, days, entries, [])
    expect(septemberRest).toBe(200)
    expect(octoberRest).toBe(400)

    // Mon - Fri shown in October: three September days, then 1 and 2 Oct.
    const caps = restCapsHc([false, false, false, true, true], octoberRest, septemberRest)
    expect(caps).toEqual([200, 200, 200, 400, 400])

    // 30 Sep: day rest 3 h, capped by September's rest (2 h), not October's (4 h).
    const sep30 = days.find((d) => d.date === '2026-09-30')!
    expect(Math.min(sep30.unassignedHc, caps[2])).toBe(200)
    // The data action adds exactly that amount (same rule as in September).
    expect(fillDayAmount(data, '2026-09-30', TODAY)).toBe(200)
    expect(fillDayAmount(data, '2026-10-01', TODAY)).toBe(400)
  })

  it("is not affected by week-level hours of this month's part", () => {
    const { data } = setup()
    data.weekAllocations['2026-10-01'] = [{ projectId: 'b', hc: 400 }]
    // October's part is fully assigned; 28 Sep still gets its 2 h.
    expect(fillDayAmount(data, '2026-10-01', TODAY)).toBe(0)
    expect(fillDayAmount(data, '2026-09-28', TODAY)).toBe(200)
  })
})
