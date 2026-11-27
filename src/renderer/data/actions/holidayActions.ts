import {
  companyDayKeyOf,
  ensureHolidayYear,
  isStatutoryHoliday,
  withCompanyDayOfYear,
  withCompanyDaySwitch,
  withHolidayYearReset,
  withStatutoryHolidays
} from '@shared/calendar'
import type { AppData, CompanyDayKey, Holiday, IsoDate } from '@shared/types'
import { commit, commitSilently } from '../history'
import { assertDate, assertNonEmpty } from './validate'

/**
 * Actions for holidays.json and the 24 / 31 December switches
 * (`settings.companyDays`). The rule (statutory always, 24 / 31 Dec per switch
 * unless a year is set on its own, own days per year) lives in
 * `@shared/calendar` companyDays.ts / holidayEdits.ts.
 */

/**
 * Pure: generates every missing holiday year (24 / 31 Dec per switch) and
 * puts back statutory holidays a stored year lacks. Existing years keep the
 * rest of their list.
 */
export function withHolidayYears(data: AppData, years: number[]): AppData {
  let holidays = withStatutoryHolidays(data.holidays)
  for (const y of years) holidays = ensureHolidayYear(holidays, y, data.settings.companyDays)
  return holidays === data.holidays ? data : { ...data, holidays }
}

/**
 * Makes sure the holiday list of each year exists. Not an undo step: screens
 * call it when they show a year.
 */
export function ensureHolidayYears(years: number[]): boolean {
  return commitSilently((data) => withHolidayYears(data, years))
}

/**
 * Adds a holiday, or renames the one already on that date. 24 / 31 Dec
 * become free in that year (remembered when the switch says otherwise).
 */
export function addHoliday(holiday: Holiday): boolean {
  assertDate(holiday.date)
  const name = assertNonEmpty(holiday.name, 'Holiday name')
  const { date } = holiday
  const year = date.slice(0, 4)
  if (companyDayKeyOf(date)) {
    return commit('addHoliday', (data) => withCompanyDayOfYear(data, date, true, { name }))
  }
  return commit('addHoliday', (data) => {
    const base = ensureHolidayYear(data.holidays, Number(year), data.settings.companyDays)[year]
    const existing = base.find((h) => h.date === date)
    if (existing?.name === name && data.holidays[year]) return data
    const list = [...base.filter((h) => h.date !== date), { date, name }]
    const sorted = list.sort((a, b) => (a.date < b.date ? -1 : 1))
    return { ...data, holidays: { ...data.holidays, [year]: sorted } }
  })
}

/**
 * Removes a holiday. A statutory holiday cannot be removed (returns false);
 * 24 / 31 Dec become a working day in that year only.
 */
export function removeHoliday(date: IsoDate): boolean {
  assertDate(date)
  if (isStatutoryHoliday(date)) return false
  if (companyDayKeyOf(date)) {
    return commit('removeHoliday', (data) => withCompanyDayOfYear(data, date, false))
  }
  const year = date.slice(0, 4)
  return commit('removeHoliday', (data) => {
    const list = data.holidays[year]
    if (!list?.some((h) => h.date === date)) return data
    return { ...data, holidays: { ...data.holidays, [year]: list.filter((h) => h.date !== date) } }
  })
}

/** 24 / 31 Dec of one year free again after it was a working day ("Doch frei"). */
export function freeCompanyDay(date: IsoDate): boolean {
  assertDate(date)
  return commit('addHoliday', (data) => withCompanyDayOfYear(data, date, true))
}

/** The switch "24 December free" / "31 December free" for all years. */
export function setCompanyDaySwitch(key: CompanyDayKey, on: boolean): boolean {
  return commit('changeHolidays', (data) => withCompanyDaySwitch(data, key, on))
}

/**
 * Replaces a year's list with the Austrian calendar (statutory holidays and
 * 24 / 31 Dec per switch; what SAP showed for that year stays).
 */
export function regenerateHolidayYear(year: number): boolean {
  if (!Number.isInteger(year) || year < 1900 || year > 9999)
    throw new Error(`Invalid year: ${year}`)
  return commit('resetHolidays', (data) => withHolidayYearReset(data, year))
}
