import type {
  CompanyDayException,
  CompanyDayKey,
  CompanyDaySettings,
  Holiday,
  IsoDate
} from '../types'
import { austrianHolidays } from './holidaysAT'

/**
 * Which days are free in Austria, as one rule for the whole app:
 * - the 13 statutory holidays (Arbeitsruhegesetz) are always free;
 * - 24 / 31 December are working days by law; the two switches in Settings
 *   (default: free, as most collective agreements say) apply to every year,
 *   a year set on its own (`exceptions`, e.g. from SAP) wins;
 * - the user's own days are stored per year in holidays.json.
 * The stored list of a year always follows this; see holidayEdits.ts.
 */

export const COMPANY_DAY_KEYS: readonly CompanyDayKey[] = ['christmasEve', 'newYearsEve']

/** Both days free, nothing set on its own: the rule before the switches existed. */
export const DEFAULT_COMPANY_DAYS: CompanyDaySettings = {
  christmasEve: true,
  newYearsEve: true,
  exceptions: []
}

export function companyDayDate(year: number, key: CompanyDayKey): IsoDate {
  return `${year}-12-${key === 'christmasEve' ? '24' : '31'}`
}

/** 'christmasEve' for any 24 Dec, 'newYearsEve' for any 31 Dec, else null. */
export function companyDayKeyOf(date: IsoDate): CompanyDayKey | null {
  const monthDay = date.slice(5)
  return monthDay === '12-24' ? 'christmasEve' : monthDay === '12-31' ? 'newYearsEve' : null
}

/** The 13 statutory Austrian holidays of a year, sorted by date. */
export function statutoryHolidays(year: number): Holiday[] {
  return austrianHolidays(year, { includeCompanyDays: false })
}

export function isStatutoryHoliday(date: IsoDate): boolean {
  return statutoryHolidays(Number(date.slice(0, 4))).some((h) => h.date === date)
}

/** The switch of a day (a damaged value counts as on, the default). */
export function companyDaySwitch(cd: CompanyDaySettings, key: CompanyDayKey): boolean {
  return cd[key] !== false
}

/** The years set on their own (a damaged file without a list has none). */
export function exceptionsOf(cd: CompanyDaySettings): CompanyDayException[] {
  return Array.isArray(cd.exceptions) ? cd.exceptions : []
}

export function exceptionOn(cd: CompanyDaySettings, date: IsoDate): CompanyDayException | null {
  return exceptionsOf(cd).find((e) => e.date === date) ?? null
}

/** Whether 24 / 31 Dec is free in a year without stored list: its exception, else the switch. */
export function companyDayFree(cd: CompanyDaySettings, date: IsoDate): boolean {
  const key = companyDayKeyOf(date)
  if (!key) return false
  return exceptionOn(cd, date)?.free ?? companyDaySwitch(cd, key)
}

/** A new year's list: the 13 statutory holidays and 24 / 31 Dec where free, sorted. */
export function generatedHolidays(
  year: number,
  cd: CompanyDaySettings = DEFAULT_COMPANY_DAYS
): Holiday[] {
  return austrianHolidays(year).filter(
    (h) => companyDayKeyOf(h.date) === null || companyDayFree(cd, h.date)
  )
}

/** 24 or 31 Dec of one year as the Settings list shows it. */
export interface CompanyDayOfYear {
  key: CompanyDayKey
  date: IsoDate
  /** Free in this year (the stored list decides; without one, the rule). */
  free: boolean
  /** This year differs from the switch. */
  ownYear: boolean
  /** ... and the SAP import set it so. */
  fromSap: boolean
}

export function companyDaysOfYear(
  list: readonly Holiday[] | undefined,
  cd: CompanyDaySettings,
  year: number
): CompanyDayOfYear[] {
  return COMPANY_DAY_KEYS.map((key) => {
    const date = companyDayDate(year, key)
    const free = list ? list.some((h) => h.date === date) : companyDayFree(cd, date)
    const ownYear = free !== companyDaySwitch(cd, key)
    const exception = exceptionOn(cd, date)
    const fromSap = ownYear && exception?.free === free && exception.fromSap
    return { key, date, free, ownYear, fromSap }
  })
}
