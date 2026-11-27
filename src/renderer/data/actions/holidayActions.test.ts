import { beforeEach, describe, expect, it } from 'vitest'
import { computeDay, makeDayContext } from '@shared/rules'
import { redo, undo } from '../history'
import { getData } from '../store'
import { setupStore } from '../testSetup'
import {
  addHoliday,
  ensureHolidayYears,
  freeCompanyDay,
  regenerateHolidayYear,
  removeHoliday,
  setCompanyDaySwitch,
  withHolidayYears
} from './holidayActions'

const dates = (year: string): string[] => (getData().holidays[year] ?? []).map((h) => h.date)

describe('holiday actions', () => {
  beforeEach(() => {
    setupStore()
  })

  it('adds, removes and regenerates holidays', () => {
    const generated = getData().holidays['2026']
    addHoliday({ date: '2026-11-15', name: 'Leopold' })
    expect(dates('2026')).toContain('2026-11-15')
    expect(removeHoliday('2026-11-15')).toBe(true)
    addHoliday({ date: '2026-12-31', name: 'Company day' })
    expect(getData().holidays['2026'].at(-1)).toEqual({ date: '2026-12-31', name: 'Company day' })
    regenerateHolidayYear(2026)
    expect(getData().holidays['2026']).toEqual(generated)
    expect(regenerateHolidayYear(2026)).toBe(false)
  })

  it('never removes a statutory holiday', () => {
    expect(removeHoliday('2026-01-01')).toBe(false)
    expect(dates('2026')).toContain('2026-01-01')
  })

  it('adding a holiday in a new year generates that year first', () => {
    addHoliday({ date: '2027-06-01', name: 'Extra' })
    expect(getData().holidays['2027'].length).toBeGreaterThan(5)
  })

  it('24 Dec switched off becomes a working day with a target, undoable', () => {
    const target = (): number =>
      computeDay('2026-12-24', undefined, makeDayContext(getData(), '2026-11-13')).targetHc
    expect(target()).toBe(0)
    setCompanyDaySwitch('christmasEve', false)
    expect(getData().settings.companyDays.christmasEve).toBe(false)
    expect(dates('2026')).not.toContain('2026-12-24')
    expect(target()).toBeGreaterThan(0)
    // new years follow the switch
    ensureHolidayYears([2031])
    expect(dates('2031')).not.toContain('2031-12-24')
    expect(dates('2031')).toContain('2031-12-31')
    undo()
    expect(getData().settings.companyDays.christmasEve).toBe(true)
    expect(dates('2026')).toContain('2026-12-24')
    redo()
    expect(target()).toBeGreaterThan(0)
  })

  it('removing 24 Dec of one year is remembered and can be undone with "Doch frei"', () => {
    removeHoliday('2026-12-24')
    expect(getData().settings.companyDays.exceptions).toEqual([
      { date: '2026-12-24', free: false, fromSap: false }
    ])
    freeCompanyDay('2026-12-24')
    expect(dates('2026')).toContain('2026-12-24')
    expect(getData().settings.companyDays.exceptions).toEqual([])
  })

  it('loads old data: settings without switches, a list lacking a statutory holiday', () => {
    const data = setupStore((d) => {
      d.holidays['2026'] = d.holidays['2026'].filter((h) => h.date !== '2026-12-08')
    })
    const loaded = withHolidayYears(data, [2026])
    expect(loaded.holidays['2026'].map((h) => h.date)).toContain('2026-12-08')
    expect(loaded.settings).toBe(data.settings)
  })
})
