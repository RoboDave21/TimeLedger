import { describe, expect, it } from 'vitest'
import { dayEntry, iv, testData, withDays } from '@shared/demo'
import { computeRange } from '@shared/rules'
import { monthTime } from './monthTime'

const TODAY = '2026-11-13'

describe('monthTime', () => {
  const data = withDays(testData(TODAY), [
    dayEntry('2026-11-10', [iv('07:00', '16:18')]), // 8.8 h, target 8.5 -> +0.3
    dayEntry('2026-11-11', [], { absence: { type: 'vacation' } }), // covered: 0
    dayEntry('2026-11-12', [], { absence: { type: 'flextime' } }) // -8.5
  ])
  const november = computeRange(data, { from: '2026-11-01', to: '2026-11-30' }, TODAY)

  it('counts only days with time data, so worked + absences - target = overtime', () => {
    const t = monthTime(november)
    expect(t.workedHc).toBe(880)
    expect(t.absenceCreditHc).toBe(850)
    expect(t.targetHc).toBe(3 * 850)
    expect(t.overtimeHc).toBe(30 - 850)
    expect(t.workedHc + t.absenceCreditHc - t.targetHc).toBe(t.overtimeHc)
    expect(t.empty).toBe(false)
  })

  it('is empty for a month without data', () => {
    const december = computeRange(data, { from: '2026-12-01', to: '2026-12-31' }, TODAY)
    expect(monthTime(december).empty).toBe(true)
  })
})
