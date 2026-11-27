import { companyDayKeyOf, companyDaysOfYear, isStatutoryHoliday } from '@shared/calendar'
import type { CompanyDaySettings, Holiday, IsoDate } from '@shared/types'

/**
 * The rows of Settings › Public holidays for one year: every day off of the
 * stored list with why it is free, plus 24 / 31 Dec where that year is a
 * working day although the switch says free ("2019: laut SAP Arbeitstag").
 * 24 / 31 Dec that are working days by the switch get no row - the switch
 * above the list says it.
 */

/** Why a year differs from its switch: SAP's statements, or set by hand / an older version. */
export type YearNote = 'sap' | 'own'

export type HolidayRow =
  | {
      kind: 'free'
      holiday: Holiday
      /** statutory: always free, cannot be removed; company: 24 / 31 Dec and the user's own days. */
      why: 'statutory' | 'company'
      /** 24 / 31 Dec free in this year only (the switch is off). */
      note: YearNote | null
    }
  | { kind: 'working'; date: IsoDate; note: YearNote }

export function holidayRows(
  list: readonly Holiday[],
  companyDays: CompanyDaySettings,
  year: number
): HolidayRow[] {
  const states = companyDaysOfYear(list, companyDays, year)
  const noteOf = (date: IsoDate): YearNote | null => {
    const s = states.find((c) => c.date === date)
    return s?.ownYear ? (s.fromSap ? 'sap' : 'own') : null
  }
  const rows: HolidayRow[] = list.map((holiday) => ({
    kind: 'free',
    holiday,
    why: isStatutoryHoliday(holiday.date) ? 'statutory' : 'company',
    note: companyDayKeyOf(holiday.date) ? noteOf(holiday.date) : null
  }))
  for (const s of states) {
    if (s.free || !s.ownYear) continue
    rows.push({ kind: 'working', date: s.date, note: s.fromSap ? 'sap' : 'own' })
  }
  const dateOf = (r: HolidayRow): IsoDate => (r.kind === 'free' ? r.holiday.date : r.date)
  return rows.sort((a, b) => (dateOf(a) < dateOf(b) ? -1 : dateOf(a) > dateOf(b) ? 1 : 0))
}
