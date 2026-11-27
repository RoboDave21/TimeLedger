import { describe, expect, it } from 'vitest'
import { DEFAULT_COMPANY_DAYS, austrianHolidays } from '@shared/calendar'
import { holidayRows, type HolidayRow } from './holidayRows'

describe('holidayRows', () => {
  it('tags the statutory holidays and 24 / 31 Dec', () => {
    const rows = holidayRows(austrianHolidays(2026), DEFAULT_COMPANY_DAYS, 2026)
    expect(rows).toHaveLength(15)
    const free = (date: string) =>
      rows.find(
        (r): r is Extract<HolidayRow, { kind: 'free' }> =>
          r.kind === 'free' && r.holiday.date === date
      )
    expect(free('2026-12-08')?.why).toBe('statutory')
    expect(free('2026-12-24')?.why).toBe('company')
    expect(rows.every((r) => r.kind === 'free' && r.note === null)).toBe(true)
  })

  it('shows a working 24 Dec of a year in words and own days as company days', () => {
    const list = [
      ...austrianHolidays(2019).filter((h) => h.date !== '2019-12-24'),
      { date: '2019-11-15', name: 'Leopold' }
    ].sort((a, b) => (a.date < b.date ? -1 : 1))
    const cd = {
      ...DEFAULT_COMPANY_DAYS,
      exceptions: [{ date: '2019-12-24', free: false, fromSap: true }]
    }
    const rows = holidayRows(list, cd, 2019)
    expect(rows.find((r) => r.kind === 'working')).toEqual({
      kind: 'working',
      date: '2019-12-24',
      note: 'sap'
    })
    expect(rows.map((r) => (r.kind === 'free' ? r.holiday.date : r.date)).slice(-4)).toEqual([
      '2019-12-24',
      '2019-12-25',
      '2019-12-26',
      '2019-12-31'
    ])
    expect(rows.find((r) => r.kind === 'free' && r.holiday.name === 'Leopold')).toMatchObject({
      why: 'company',
      note: null
    })
  })

  it('a 24 Dec free in one year only while the switch is off gets a note; off by switch gets no row', () => {
    const cd = { ...DEFAULT_COMPANY_DAYS, christmasEve: false, newYearsEve: false }
    const list = austrianHolidays(2020).filter((h) => h.date !== '2020-12-31')
    const rows = holidayRows(list, cd, 2020)
    expect(rows.find((r) => r.kind === 'free' && r.holiday.date === '2020-12-24')).toMatchObject({
      note: 'own'
    })
    expect(rows.some((r) => r.kind === 'working')).toBe(false)
    expect(rows).toHaveLength(14)
  })
})
