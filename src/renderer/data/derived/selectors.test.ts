import { describe, expect, it } from 'vitest'
import { CATEGORY_IDS } from '@shared/defaults'
import { createDemoData, testData, testProject } from '@shared/demo'
import { computeRange } from '@shared/rules'
import {
  activeProjectsSorted,
  countDays,
  dayContextOf,
  rangeComputed,
  weekRangeFrom
} from './selectors'

const TODAY = '2026-11-13'

describe('selectors', () => {
  it('rangeComputed matches the shared computeRange', () => {
    const data = createDemoData(TODAY)
    const ctx = dayContextOf(data.settings, data.holidays, TODAY)
    const week = weekRangeFrom('2026-11-09')
    expect(week).toEqual({ from: '2026-11-09', to: '2026-11-15' })
    expect(rangeComputed(data.days, ctx, week)).toEqual(computeRange(data, week, TODAY))
  })

  it('sorts active projects by category order then name', () => {
    const doc = testData(TODAY).projects
    doc.projects = [
      testProject('1', { name: 'zeta', categoryId: CATEGORY_IDS.costCenter }),
      testProject('2', { name: 'Beta', categoryId: CATEGORY_IDS.execution }),
      testProject('3', { name: 'alpha', categoryId: CATEGORY_IDS.execution }),
      testProject('4', { name: 'Old', categoryId: CATEGORY_IDS.costCenter, status: 'archived' })
    ]
    expect(activeProjectsSorted(doc).map((p) => p.name)).toEqual(['zeta', 'alpha', 'Beta'])
  })

  it('counts stored days', () => {
    const data = createDemoData(TODAY)
    const expected = Object.values(data.days).flatMap((y) => Object.keys(y)).length
    expect(countDays(data.days)).toBe(expected)
    expect(expected).toBeGreaterThan(0)
  })
})
