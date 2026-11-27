import { beforeEach, describe, expect, it } from 'vitest'
import { buildAreaFile, parseAreaFile, areaFileText } from '@shared/dataAreas'
import { testData } from '@shared/demo'
import { computeDay, makeDayContext } from '@shared/rules'
import { undo } from '../history'
import { getData } from '../store'
import { setupStore, TEST_TODAY } from '../testSetup'
import { importDataArea } from './dataAreaActions'
import { applyDayEntries } from './dayActions'

/**
 * Public holidays of earlier years count at once after an import of times or
 * a GFOS paste (not only after a restart). Fictitious data: 2 h worked on
 * Austria's National Day 2023 (Thursday 26 Oct) is +2 h flextime, not -6.50 h.
 */

const HOLIDAY = '2023-10-26'
const ENTRY = {
  date: HOLIDAY,
  intervals: [{ start: 600, end: 720, kind: 'office' as const }],
  allocations: []
}

function flexOfHoliday(): number {
  const data = getData()
  return computeDay(HOLIDAY, data.days['2023']?.[HOLIDAY], makeDayContext(data, TEST_TODAY))
    .flexDeltaHc
}

describe('holiday years of imported days', () => {
  beforeEach(() => {
    setupStore()
  })

  it('a times area file generates the holidays of its years in the same undo step', () => {
    const source = testData(TEST_TODAY)
    source.days['2023'] = { [HOLIDAY]: ENTRY }
    const parsed = parseAreaFile(areaFileText(buildAreaFile(source, 'times', '0.0.0')), 'times')
    if (!parsed.ok) throw new Error('area file rejected')
    importDataArea(parsed.file, false)
    expect(getData().holidays['2023']?.some((h) => h.date === HOLIDAY)).toBe(true)
    expect(flexOfHoliday()).toBe(200)
    undo()
    expect(getData().holidays['2023']).toBeUndefined()
  })

  it('GFOS days (applyDayEntries) generate the holidays of their years', () => {
    applyDayEntries([ENTRY], 'importClockTimes')
    expect(getData().holidays['2023']?.some((h) => h.date === HOLIDAY)).toBe(true)
    expect(flexOfHoliday()).toBe(200)
  })

  it('the day rules fall back to the generated list for a year with no stored entry', () => {
    const data = testData(TEST_TODAY, [2026])
    expect(data.holidays['2023']).toBeUndefined()
    const day = computeDay(HOLIDAY, ENTRY, makeDayContext(data, TEST_TODAY))
    expect(day.targetHc).toBe(0)
    expect(day.flexDeltaHc).toBe(200)
    // A stored year is taken as it is, also when a holiday was removed from it.
    data.holidays['2023'] = []
    expect(computeDay(HOLIDAY, ENTRY, makeDayContext(data, TEST_TODAY)).targetHc).toBe(850)
  })
})
