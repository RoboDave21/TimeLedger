import { describe, expect, it } from 'vitest'
import type { CompanyDaySettings, Holiday, HolidaysDoc } from '../types'
import {
  DEFAULT_COMPANY_DAYS,
  companyDayKeyOf,
  companyDaysOfYear,
  generatedHolidays,
  isStatutoryHoliday
} from './companyDays'
import {
  withCompanyDayOfYear,
  withCompanyDaySwitch,
  withHolidayYearReset,
  withStatutoryHolidays
} from './holidayEdits'
import { austrianHolidays } from './holidaysAT'
import { ensureHolidayYear } from './holidayLookup'

const dates = (list: readonly Holiday[] | undefined): string[] => (list ?? []).map((h) => h.date)

function dataOf(holidays: HolidaysDoc, cd: Partial<CompanyDaySettings> = {}) {
  return { holidays, settings: { companyDays: { ...DEFAULT_COMPANY_DAYS, ...cd } } }
}

/** A year as an older version stored it, without 24 Dec (removed by hand or by the SAP import). */
const without24 = (year: number): Holiday[] =>
  austrianHolidays(year).filter((h) => h.date !== `${year}-12-24`)

describe('the rule', () => {
  it('knows the statutory holidays and 24 / 31 Dec', () => {
    expect(isStatutoryHoliday('2026-12-08')).toBe(true)
    expect(isStatutoryHoliday('2026-12-24')).toBe(false)
    expect(isStatutoryHoliday('2026-04-03')).toBe(false) // Good Friday
    expect(isStatutoryHoliday('2026-11-15')).toBe(false) // patron saint (Leopold)
    expect(companyDayKeyOf('2019-12-24')).toBe('christmasEve')
    expect(companyDayKeyOf('2019-12-31')).toBe('newYearsEve')
    expect(companyDayKeyOf('2019-12-25')).toBeNull()
  })

  it('generates a year per switch and exception', () => {
    expect(generatedHolidays(2026)).toHaveLength(15)
    const off = { ...DEFAULT_COMPANY_DAYS, christmasEve: false }
    expect(dates(generatedHolidays(2026, off))).not.toContain('2026-12-24')
    expect(dates(generatedHolidays(2026, off))).toContain('2026-12-31')
    const sap = { ...off, exceptions: [{ date: '2026-12-24', free: true, fromSap: true }] }
    expect(dates(generatedHolidays(2026, sap))).toContain('2026-12-24')
    expect(ensureHolidayYear({}, 2027, off)['2027']).toHaveLength(14)
  })
})

describe('switching 24 / 31 Dec for all years', () => {
  it('changes every stored year and keeps years set on their own', () => {
    const cd = { exceptions: [{ date: '2019-12-24', free: false, fromSap: true }] }
    const data = dataOf({ '2019': without24(2019), '2020': austrianHolidays(2020) }, cd)
    const off = withCompanyDaySwitch(data, 'christmasEve', false)
    expect(dates(off.holidays['2020'])).not.toContain('2020-12-24')
    expect(dates(off.holidays['2020'])).toContain('2020-12-31')
    const on = withCompanyDaySwitch(off, 'christmasEve', true)
    expect(on.holidays['2020']).toEqual(austrianHolidays(2020))
    // 2019 stays a working day "laut SAP" through both switches
    expect(dates(on.holidays['2019'])).not.toContain('2019-12-24')
    expect(companyDaysOfYear(on.holidays['2019'], on.settings.companyDays, 2019)[0]).toMatchObject({
      free: false,
      ownYear: true,
      fromSap: true
    })
    expect(withCompanyDaySwitch(on, 'christmasEve', true)).toBe(on)
  })

  it('reads an old list without 24 Dec as a year on its own and keeps it', () => {
    const data = dataOf({ '2019': without24(2019), '2020': austrianHolidays(2020) })
    const before = companyDaysOfYear(data.holidays['2019'], data.settings.companyDays, 2019)
    expect(before[0]).toMatchObject({ free: false, ownYear: true, fromSap: false })
    expect(before[1]).toMatchObject({ free: true, ownYear: false })
    const back = withCompanyDaySwitch(
      withCompanyDaySwitch(data, 'christmasEve', false),
      'christmasEve',
      true
    )
    expect(dates(back.holidays['2019'])).not.toContain('2019-12-24')
    expect(back.settings.companyDays.exceptions).toEqual([
      { date: '2019-12-24', free: false, fromSap: false }
    ])
  })
})

describe('one year', () => {
  it('a working day equal to the switch needs no exception; differing ones are remembered', () => {
    const data = dataOf({ '2026': austrianHolidays(2026) })
    const working = withCompanyDayOfYear(data, '2026-12-31', false)
    expect(dates(working.holidays['2026'])).not.toContain('2026-12-31')
    expect(working.settings.companyDays.exceptions).toEqual([
      { date: '2026-12-31', free: false, fromSap: false }
    ])
    const again = withCompanyDayOfYear(working, '2026-12-31', true)
    expect(again.holidays['2026']).toEqual(austrianHolidays(2026))
    expect(again.settings.companyDays.exceptions).toEqual([])
    expect(withCompanyDayOfYear(again, '2026-12-31', true)).toBe(again)
  })

  it('keeps a rename and renames on request', () => {
    const data = dataOf({ '2026': austrianHolidays(2026) })
    const renamed = withCompanyDayOfYear(data, '2026-12-24', true, { name: 'Heiliger Abend' })
    expect(renamed.holidays['2026'].find((h) => h.date === '2026-12-24')?.name).toBe(
      'Heiliger Abend'
    )
    expect(renamed.settings).toBe(data.settings)
  })

  it('the SAP import remembers its years even when they match the switch', () => {
    const data = dataOf({}, { christmasEve: false })
    const sap = withCompanyDayOfYear(data, '2019-12-24', true, { fromSap: true })
    expect(dates(sap.holidays['2019'])).toContain('2019-12-24')
    expect(sap.holidays['2019']).toHaveLength(15)
    expect(sap.settings.companyDays.exceptions).toEqual([
      { date: '2019-12-24', free: true, fromSap: true }
    ])
  })

  it('refuses dates that are not 24 / 31 Dec', () => {
    expect(() => withCompanyDayOfYear(dataOf({}), '2026-12-25', false)).toThrow()
  })
})

describe('reset and the statutory holidays', () => {
  it('reset follows the switches, drops own days and own years, keeps SAP years', () => {
    const list = [...without24(2019), { date: '2019-11-15', name: 'Leopold' }]
    const data = dataOf(
      { '2019': list },
      {
        newYearsEve: false,
        exceptions: [
          { date: '2019-12-24', free: false, fromSap: true },
          { date: '2019-12-31', free: true, fromSap: false },
          { date: '2020-12-31', free: true, fromSap: false }
        ]
      }
    )
    const reset = withHolidayYearReset(data, 2019)
    expect(reset.holidays['2019']).toHaveLength(13)
    expect(reset.settings.companyDays.exceptions).toEqual([
      { date: '2019-12-24', free: false, fromSap: true },
      { date: '2020-12-31', free: true, fromSap: false }
    ])
  })

  it('puts back a statutory holiday an old list lacks and leaves complete lists alone', () => {
    const doc = { '2025': austrianHolidays(2025).filter((h) => h.date !== '2025-12-08') }
    const fixed = withStatutoryHolidays(doc)
    expect(dates(fixed['2025'])).toContain('2025-12-08')
    expect(fixed['2025']).toHaveLength(15)
    const complete = { '2026': austrianHolidays(2026), '2027': [] as Holiday[] }
    const filled = withStatutoryHolidays(complete)
    expect(filled['2026']).toBe(complete['2026'])
    expect(filled['2027']).toHaveLength(13)
    const whole = { '2026': austrianHolidays(2026) }
    expect(withStatutoryHolidays(whole)).toBe(whole)
  })

  it('keeps renamed statutory holidays and own days of old lists', () => {
    const list = austrianHolidays(2025).map((h) =>
      h.date === '2025-12-08' ? { date: h.date, name: 'Maria Empfängnis' } : h
    )
    const doc = { '2025': [...list, { date: '2025-11-15', name: 'Leopold' }] }
    expect(withStatutoryHolidays(doc)).toBe(doc)
  })
})
