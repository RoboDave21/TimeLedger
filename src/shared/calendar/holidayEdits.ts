import type {
  CompanyDayException,
  CompanyDayKey,
  CompanyDaySettings,
  Holiday,
  HolidaysDoc,
  IsoDate
} from '../types'
import {
  companyDayDate,
  companyDayKeyOf,
  companyDaySwitch,
  exceptionOn,
  exceptionsOf,
  generatedHolidays,
  statutoryHolidays
} from './companyDays'
import { austrianHolidays } from './holidaysAT'

/**
 * Changes of the holiday list that keep it true to the rule in
 * companyDays.ts: holidays.json stays the list every screen reads, and
 * `settings.companyDays` remembers the switches and the years set on their
 * own. Pure; each returns `data` itself when nothing changes.
 */

/** The parts these read and write (AppData fits). */
interface HolidayData {
  holidays: HolidaysDoc
  settings: { companyDays: CompanyDaySettings }
}

const byDate = (a: Holiday, b: Holiday): number => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0)

/** The built-in entry of a date (with its key), or null. */
function builtIn(date: IsoDate): Holiday | null {
  return austrianHolidays(Number(date.slice(0, 4))).find((h) => h.date === date) ?? null
}

function same(a: unknown, b: unknown): boolean {
  return JSON.stringify(a) === JSON.stringify(b)
}

function withParts<T extends HolidayData>(
  data: T,
  holidays: HolidaysDoc,
  companyDays: CompanyDaySettings
): T {
  const listsSame = same(holidays, data.holidays)
  const daysSame = same(companyDays, data.settings.companyDays)
  if (listsSame && daysSame) return data
  return {
    ...data,
    holidays: listsSame ? data.holidays : holidays,
    settings: daysSame ? data.settings : { ...data.settings, companyDays }
  }
}

function withException(
  list: readonly CompanyDayException[],
  date: IsoDate,
  exception: CompanyDayException | null
): CompanyDayException[] {
  const rest = list.filter((e) => e.date !== date)
  return exception ? [...rest, exception].sort((a, b) => (a.date < b.date ? -1 : 1)) : rest
}

/**
 * Flips a switch for all years. A year whose day differs from the old switch,
 * or that is already set on its own, keeps what it is and is remembered as set
 * on its own (so switching back brings nothing back that SAP or the user
 * changed); every other stored year follows the new switch.
 */
export function withCompanyDaySwitch<T extends HolidayData>(
  data: T,
  key: CompanyDayKey,
  on: boolean
): T {
  const cd = data.settings.companyDays
  const old = companyDaySwitch(cd, key)
  if (old === on) return data
  let exceptions = exceptionsOf(cd)
  const holidays: HolidaysDoc = { ...data.holidays }
  for (const [year, list] of Object.entries(data.holidays)) {
    if (!/^\d{4}$/.test(year) || !Array.isArray(list)) continue
    const date = companyDayDate(Number(year), key)
    const listed = list.some((h) => h.date === date)
    const recorded = exceptionOn(cd, date)
    if (recorded || listed !== old) {
      const fromSap = recorded?.free === listed && recorded.fromSap
      exceptions = withException(exceptions, date, { date, free: listed, fromSap })
    } else if (on) {
      const entry = builtIn(date)
      if (entry) holidays[year] = [...list, entry].sort(byDate)
    } else {
      holidays[year] = list.filter((h) => h.date !== date)
    }
  }
  return withParts(data, holidays, { ...cd, [key]: on, exceptions })
}

/**
 * Sets 24 or 31 Dec of one year free or not (a renamed day keeps its name;
 * `name` renames it). Equal to the switch and not from SAP: the year simply
 * follows the switch again; otherwise it is remembered as set on its own.
 */
export function withCompanyDayOfYear<T extends HolidayData>(
  data: T,
  date: IsoDate,
  free: boolean,
  opts: { fromSap?: boolean; name?: string } = {}
): T {
  const key = companyDayKeyOf(date)
  if (!key) throw new Error(`Not 24 / 31 December: ${date}`)
  const cd = data.settings.companyDays
  const year = date.slice(0, 4)
  const base = data.holidays[year] ?? generatedHolidays(Number(year), cd)
  const current = base.find((h) => h.date === date) ?? builtIn(date)
  let list = base.filter((h) => h.date !== date)
  if (free && current) {
    const entry =
      opts.name !== undefined && opts.name !== current.name ? { date, name: opts.name } : current
    list = [...list, entry].sort(byDate)
  }
  const recorded = exceptionOn(cd, date)
  const fromSap = opts.fromSap === true || (recorded?.free === free && recorded.fromSap)
  const exception = free === companyDaySwitch(cd, key) && !fromSap ? null : { date, free, fromSap }
  const exceptions = withException(exceptionsOf(cd), date, exception)
  return withParts(data, { ...data.holidays, [year]: list }, { ...cd, exceptions })
}

/**
 * "Reset {year} to the Austrian calendar": the 13 statutory holidays and
 * 24 / 31 Dec per switch. Own days, renames and the user's own settings of
 * this year go; what SAP showed for this year stays.
 */
export function withHolidayYearReset<T extends HolidayData>(data: T, year: number): T {
  const cd = data.settings.companyDays
  const exceptions = exceptionsOf(cd).filter((e) => e.fromSap || !e.date.startsWith(`${year}-`))
  const next = { ...cd, exceptions }
  return withParts(data, { ...data.holidays, [year]: generatedHolidays(year, next) }, next)
}

/**
 * The statutory holidays are always in the list: a stored year that lacks
 * one (removed in an older version) gets it back. Returns `doc` itself when
 * every year is complete.
 */
export function withStatutoryHolidays(doc: HolidaysDoc): HolidaysDoc {
  let next = doc
  for (const [year, list] of Object.entries(doc)) {
    if (!/^\d{4}$/.test(year) || !Array.isArray(list)) continue
    const missing = statutoryHolidays(Number(year)).filter(
      (s) => !list.some((h) => h.date === s.date)
    )
    if (missing.length === 0) continue
    if (next === doc) next = { ...doc }
    next[year] = [...list, ...missing].sort(byDate)
  }
  return next
}
