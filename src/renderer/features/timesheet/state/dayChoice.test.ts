import { beforeEach, describe, expect, it } from 'vitest'
import { dayEntry } from '@shared/demo'
import { computeDay, makeDayContext } from '@shared/rules'
import { getData, setAbsenceRange, undo } from '@renderer/data'
import { setupStore, TEST_TODAY } from '@renderer/data/testSetup'
import { chooseDay, confirmPendingAbsence } from './dayChoice'
import { useTimesheetUi } from './timesheetUi'

/**
 * A whole-day absence on a day with worked hours taken over (old workbook)
 * and no clock times: never both at once, so no +8.50 h phantom flextime.
 * Fictitious data.
 */

const DAY = '2026-11-16'
const flexOf = (date: string) =>
  computeDay(date, getData().days['2026']?.[date], makeDayContext(getData(), TEST_TODAY))
    .flexDeltaHc

describe('whole-day absence on a day with hours taken over', () => {
  beforeEach(() => {
    setupStore((data) => {
      data.days['2026'] = {
        [DAY]: dayEntry(DAY, [], { workedOverrideHc: 850, workedOverrideSource: 'legacyExcel' })
      }
    })
    useTimesheetUi.setState({ pendingAbsence: null })
  })

  it('one day: asks first, then replaces the taken-over value', () => {
    chooseDay(DAY, 'vacation')
    expect(getData().days['2026']![DAY]!.absence).toBeUndefined()
    expect(useTimesheetUi.getState().pendingAbsence).toEqual({ date: DAY, type: 'vacation' })
    confirmPendingAbsence()
    const entry = getData().days['2026']![DAY]!
    expect(entry.absence).toEqual({ type: 'vacation' })
    expect(entry.workedOverrideHc).toBeUndefined()
    expect(flexOf(DAY)).toBe(0)
    undo()
    expect(getData().days['2026']![DAY]!.workedOverrideHc).toBe(850)
  })

  it('several days: the day is skipped and named', () => {
    const plan = setAbsenceRange({ from: DAY, to: '2026-11-17' }, 'vacation')
    expect(plan.skipped).toEqual([DAY])
    expect(getData().days['2026']![DAY]!.absence).toBeUndefined()
    expect(flexOf(DAY)).toBe(0)
  })
})
