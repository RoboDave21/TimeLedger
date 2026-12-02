/**
 * Time credited by hand as store actions: one undo step per click, stored per
 * rule, replaced by SAP's value (one day, all days, or confirmed silently).
 */
import { beforeEach, describe, expect, it } from 'vitest'
import { iv } from '@shared/demo'
import { getDayEntry } from '@shared/rules'
import { undo } from '../history'
import { getData } from '../store'
import { setupStore } from '../testSetup'
import { setIntervals, setWholeDayAbsence } from './dayActions'
import { creditFrameCut, removeManualCredit, setManualCredit } from './manualCreditActions'
import { confirmManualCredits, takeSapValue, takeSapValues } from './sapStatementActions'

const DAY = '2026-11-10' // Tuesday
const entry = () => getDayEntry(getData(), DAY)

describe('time credited by hand', () => {
  beforeEach(() => {
    setupStore()
    setIntervals(DAY, [iv('06:15', '12:00'), iv('12:30', '15:30')])
  })

  it('"Credit anyway" stores the rule; undo takes it back', () => {
    setManualCredit(DAY, 'frameStart', 'all', 30)
    expect(entry()?.manualCredit).toEqual({ frameStart: 'all' })
    void undo()
    expect(entry()?.manualCredit).toBeUndefined()
  })

  it('"Other value…" stores minutes; the full amount and 0 are the same as all / undo', () => {
    setManualCredit(DAY, 'frameStart', 20, 30)
    expect(entry()?.manualCredit).toEqual({ frameStart: 20 })
    setManualCredit(DAY, 'frameStart', 30, 30)
    expect(entry()?.manualCredit).toEqual({ frameStart: 'all' })
    setManualCredit(DAY, 'frameStart', 0, 30)
    expect(entry()).not.toHaveProperty('manualCredit')
    expect(() => setManualCredit(DAY, 'break', 2.5, 10)).toThrow()
  })

  it('"Credit" in the list credits the frame cut; removing takes every rule back', () => {
    creditFrameCut(DAY, { frameStart: 30, frameEnd: 0 })
    expect(entry()?.manualCredit).toEqual({ frameStart: 'all' })
    setManualCredit(DAY, 'break', 5, 10)
    removeManualCredit(DAY)
    expect(entry()).not.toHaveProperty('manualCredit')
  })

  it('SAP value replaces it: one day, several days, or confirmed', () => {
    setManualCredit(DAY, 'frameStart', 'all', 30)
    takeSapValue(DAY, 850)
    expect(entry()).toMatchObject({ workedOverrideHc: 850, workedOverrideSource: 'sapStatement' })
    expect(entry()).not.toHaveProperty('manualCredit')
    void undo()
    expect(entry()?.manualCredit).toEqual({ frameStart: 'all' })
    takeSapValues([
      { date: DAY, workedHc: 860 },
      { date: '2026-11-11', workedHc: 0 }
    ])
    expect(entry()?.workedOverrideHc).toBe(860)
    void undo()
    confirmManualCredits([{ date: DAY, workedHc: 875 }])
    expect(entry()).toMatchObject({ workedOverrideHc: 875, workedOverrideSource: 'sapStatement' })
    expect(entry()).not.toHaveProperty('manualCredit')
  })

  it('a whole-day absence removes it with the times', () => {
    setManualCredit(DAY, 'frameStart', 'all', 30)
    setWholeDayAbsence(DAY, 'vacation')
    expect(entry()).not.toHaveProperty('manualCredit')
  })
})
