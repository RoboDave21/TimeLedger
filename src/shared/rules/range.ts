import { eachDay } from '../calendar/dates'
import type { AppData, DateRange, IsoDate } from '../types'
import { getDayEntry, makeDayContext } from './context'
import { computeDay, type DayComputed } from './dayComputation'

/** Computes every calendar day of a range, including days without an entry. */
export function computeRange(data: AppData, range: DateRange, today: IsoDate): DayComputed[] {
  const ctx = makeDayContext(data, today)
  return eachDay(range).map((date) => computeDay(date, getDayEntry(data, date), ctx))
}
