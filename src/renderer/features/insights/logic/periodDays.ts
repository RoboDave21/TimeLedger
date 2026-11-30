/**
 * "The year in days" (Insights): one square per working day of the period,
 * laid out in ISO-week columns with one row per weekday (Mon - Fri, plus
 * Saturday / Sunday only when the period has a scheduled or worked day on
 * them). Each day gets one mark - which account paid it, like the kind
 * colours of the Timesheet: worked, vacation, flextime off, short-time work,
 * sick, doctor's visit, other absence, holiday, no data; days after today are
 * only outlined. A worked day with part of it away (half a vacation day, a
 * doctor's visit) stays "worked" and carries that kind as `part`. A worked
 * day also carries its place of work when it was not the office: home office
 * (at least one home-office interval) or a business trip (incl. passive
 * travel); a business trip wins when it was both. A home-office day where
 * only part of the work was at home (the rest office or training) is marked
 * `homeOfficePart` and drawn half green.
 * Display only: the figures of the page are not computed from this.
 */
import { addDays, isoWeekOf, mondayOf } from '@shared/calendar'
import type { DayComputed } from '@shared/rules'
import type { DateRange, Hc, Holiday, IsoDate, WeekdayIndex } from '@shared/types'

/** Kinds of time away, in the order of the legend. */
export const AWAY_MARKS = ['vacation', 'flextime', 'shortTime', 'sick', 'doctor', 'other'] as const
export type AwayMark = (typeof AWAY_MARKS)[number]

export type DayMark = 'worked' | AwayMark | 'holiday' | 'noData' | 'free' | 'future'

/** Where a worked day was worked, when not in the office. */
export type WorkPlace = 'homeoffice' | 'businessTrip'

export interface PeriodDay {
  date: IsoDate
  mark: DayMark
  /** A worked day with part of it away: that kind (the one with the most hours). */
  part?: AwayMark
  /** A worked day at home or away (a business trip wins over home office). */
  place?: WorkPlace
  /** A business trip day that was also home office in part (the hover text names both). */
  alsoHomeOffice?: boolean
  /**
   * A home-office day where only part of the work was at home (the rest in the
   * office or at a training): drawn half green, half office.
   */
  homeOfficePart?: boolean
  workedHc: Hc
  /** Hours of the away kind (the mark's, or the part's). */
  awayHc: Hc
  /** The holiday of a holiday mark (its name for the tooltip). */
  holiday?: Holiday
}

export interface PeriodWeek {
  monday: IsoDate
  isoWeek: number
  /** One cell per shown weekday (`PeriodDays.rows`); null outside the period. */
  cells: (PeriodDay | null)[]
  /** Set on the week where a month's first shown day lies: that month (1..12). */
  month?: number
}

export interface PeriodDays {
  /** Shown weekdays, 0 = Monday. */
  rows: WeekdayIndex[]
  weeks: PeriodWeek[]
  /**
   * Days per away kind (whole days and parts of worked days), holidays, days
   * without data, and the worked squares by place (office + homeoffice +
   * businessTrip = the worked days). `homeofficePart`: of the home-office
   * days, those only partly from home (they count as home office too).
   */
  counts: Record<AwayMark | 'holiday' | 'noData' | 'office' | WorkPlace | 'homeofficePart', number>
  /** 'row' for a month or a short range (up to six weeks), else week columns. */
  layout: 'row' | 'grid'
}

/** A month spans at most six ISO weeks; up to that the days stand in one row. */
export const ROW_LAYOUT_MAX_WEEKS = 6

/** The away kind of a day with the most hours (legend order on a tie), or null. */
function largestAway(d: DayComputed): { mark: AwayMark; hc: Hc } | null {
  const k = d.absenceByKind
  const hours: Record<AwayMark, Hc> = {
    vacation: k.vacation,
    flextime: k.flextimeOff,
    shortTime: k.shortTime,
    sick: k.sick,
    doctor: k.doctor,
    other: k.other
  }
  let best: { mark: AwayMark; hc: Hc } | null = null
  for (const mark of AWAY_MARKS) {
    if (hours[mark] > 0 && (!best || hours[mark] > best.hc)) best = { mark, hc: hours[mark] }
  }
  return best
}

/** The mark of one counted day (worked first, then a holiday, then time away). */
export function dayMark(d: DayComputed): PeriodDay {
  const away = largestAway(d)
  const base = { date: d.date, workedHc: d.workOnlyHc, awayHc: away?.hc ?? 0 }
  if (d.workOnlyHc > 0) {
    const worked: PeriodDay = { ...base, mark: 'worked' }
    if (away) worked.part = away.mark
    if (d.businessTrip) worked.place = 'businessTrip'
    else if (d.homeOffice) {
      worked.place = 'homeoffice'
      if (!d.homeOfficeOnly) worked.homeOfficePart = true
    }
    if (d.businessTrip && d.homeOffice) worked.alsoHomeOffice = true
    return worked
  }
  if (d.holiday && d.scheduleHc > 0)
    return { ...base, mark: 'holiday', awayHc: 0, holiday: d.holiday }
  if (away) return { ...base, mark: away.mark }
  if (d.scheduleHc === 0) return { ...base, mark: 'free' }
  return { ...base, mark: 'noData' }
}

/**
 * @param period the whole period (days after today are outlined)
 * @param days   the computed days of the counted range (the period up to today)
 */
export function buildPeriodDays(
  period: DateRange,
  days: readonly DayComputed[],
  today: IsoDate
): PeriodDays {
  const byDate = new Map(days.map((d) => [d.date, d]))
  const weekendUsed = (wd: WeekdayIndex): boolean =>
    days.some((d) => d.weekday === wd && (d.scheduleHc > 0 || d.workOnlyHc > 0))
  const rows: WeekdayIndex[] = [0, 1, 2, 3, 4]
  for (const wd of [5, 6] as const) if (weekendUsed(wd)) rows.push(wd)

  const counts: PeriodDays['counts'] = {
    vacation: 0,
    flextime: 0,
    shortTime: 0,
    sick: 0,
    doctor: 0,
    other: 0,
    holiday: 0,
    noData: 0,
    office: 0,
    homeoffice: 0,
    homeofficePart: 0,
    businessTrip: 0
  }
  const cellOf = (date: IsoDate): PeriodDay | null => {
    if (date < period.from || date > period.to) return null
    if (date > today) return { date, mark: 'future', workedHc: 0, awayHc: 0 }
    const d = byDate.get(date)
    if (!d) return null
    const cell = dayMark(d)
    const counted = cell.part ?? cell.mark
    if (counted in counts) counts[counted as keyof typeof counts]++
    if (cell.mark === 'worked') counts[cell.place ?? 'office']++
    if (cell.homeOfficePart) counts.homeofficePart++
    return cell
  }

  const weeks: PeriodWeek[] = []
  let lastMonth = 0
  for (let monday = mondayOf(period.from); monday <= period.to; monday = addDays(monday, 7)) {
    const cells = rows.map((wd) => cellOf(addDays(monday, wd)))
    const week: PeriodWeek = { monday, isoWeek: isoWeekOf(monday).week, cells }
    const first = cells.find((c) => c && Number(c.date.slice(5, 7)) !== lastMonth)
    if (first) {
      lastMonth = Number(first.date.slice(5, 7))
      week.month = lastMonth
    }
    weeks.push(week)
  }
  return {
    rows,
    weeks,
    counts,
    layout: weeks.length <= ROW_LAYOUT_MAX_WEEKS ? 'row' : 'grid'
  }
}

/** Shown cells of the period in date order (row layout). */
export function cellsInOrder(p: PeriodDays): PeriodDay[] {
  return p.weeks.flatMap((w) => w.cells.filter((c): c is PeriodDay => c !== null))
}
