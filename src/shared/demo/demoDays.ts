import { addDays, eachDay, weekdayIndex } from '../calendar/dates'
import { mondayOf } from '../calendar/isoWeek'
import type { DayEntry, Holiday, IsoDate, TimeInterval } from '../types'
import type { Rng } from './rng'

/**
 * Fictitious clock times and absences for the demo data set: the last ~16
 * weeks up to yesterday plus a few planned vacation days.
 */

const FRAME_END_SAFE = 18 * 60 + 55

function interval(start: number, end: number, home: boolean): TimeInterval {
  return { start, end, kind: home ? 'homeoffice' : 'office' }
}

/** Mon-Thu: two intervals around lunch, sometimes a third evening homeoffice slot. */
function longDay(rng: Rng): TimeInterval[] {
  const home = rng.chance(0.25)
  const start = 7 * 60 + rng.int(0, 50)
  if (rng.chance(0.08)) {
    // No lunch break clocked: the break rule deducts the missing minutes.
    return [interval(start, start + 520 + rng.int(-20, 30), home)]
  }
  const lunchStart = 11 * 60 + 30 + rng.int(0, 60)
  const lunchEnd = lunchStart + 30 + rng.int(0, 20)
  const net = 510 + rng.int(-30, 60)
  const end = Math.min(FRAME_END_SAFE, lunchEnd + net - (lunchStart - start))
  if (rng.chance(0.12) && end - 16 * 60 >= 45) {
    const evening = 17 * 60 + 30 + rng.int(0, 30)
    const pause = Math.min(end, 16 * 60 + rng.int(0, 30))
    return [
      interval(start, lunchStart, home),
      interval(lunchEnd, pause, home),
      interval(evening, Math.min(FRAME_END_SAFE, evening + (end - pause)), true)
    ]
  }
  return [interval(start, lunchStart, home), interval(lunchEnd, end, home)]
}

/** Friday: one interval of roughly 4.5-5.5 h. */
function shortDay(rng: Rng): TimeInterval[] {
  const start = 7 * 60 + rng.int(0, 45)
  return [interval(start, start + 270 + rng.int(0, 60), rng.chance(0.3))]
}

export interface DemoDayPlan {
  entries: DayEntry[]
  /** Working days with clock times, oldest first (candidates for allocations). */
  workDates: IsoDate[]
}

/** A day with a paid doctor's visit inside working time. */
const DOCTOR_DAY: TimeInterval[] = [
  { start: 7 * 60 + 5, end: 8 * 60, kind: 'office' },
  { start: 8 * 60, end: 8 * 60 + 45, kind: 'paidAbsence', note: 'Doctor' },
  { start: 8 * 60 + 45, end: 12 * 60 + 10, kind: 'office' },
  { start: 12 * 60 + 45, end: 16 * 60 + 30, kind: 'office' }
]

const NOTES = ['Site visit Plant Alpha', 'Workshop with supplier', 'Team offsite planning', 'Review meeting ran late']

export function demoDays(today: IsoDate, holidays: Map<IsoDate, Holiday>, rng: Rng): DemoDayPlan {
  const start = mondayOf(addDays(today, -16 * 7))
  const yesterday = addDays(today, -1)
  const isWorkday = (d: IsoDate): boolean => weekdayIndex(d) < 5 && !holidays.has(d)

  const vacationWeek = mondayOf(addDays(today, -9 * 7))
  const firstWorkdayFrom = (d: IsoDate, longOnly: boolean): IsoDate => {
    let x = d
    while (!isWorkday(x) || (longOnly && weekdayIndex(x) > 3)) x = addDays(x, 1)
    return x
  }
  const flextimeDay = firstWorkdayFrom(addDays(today, -33), true)
  const sickDay = firstWorkdayFrom(addDays(today, -20), false)
  const doctorDay = firstWorkdayFrom(addDays(today, -45), true)

  const entries: DayEntry[] = []
  const workDates: IsoDate[] = []
  let noteIndex = 0
  for (const date of eachDay({ from: start, to: yesterday })) {
    if (!isWorkday(date)) continue
    if (date >= vacationWeek && date <= addDays(vacationWeek, 4)) {
      entries.push({ date, intervals: [], absence: { type: 'vacation' }, allocations: [] })
    } else if (date === flextimeDay) {
      entries.push({ date, intervals: [], absence: { type: 'flextime' }, allocations: [] })
    } else if (date === sickDay) {
      entries.push({ date, intervals: [], absence: { type: 'sick' }, allocations: [] })
    } else {
      const intervals =
        date === doctorDay ? DOCTOR_DAY : weekdayIndex(date) === 4 ? shortDay(rng) : longDay(rng)
      const entry: DayEntry = { date, intervals: intervals.map((iv) => ({ ...iv })), allocations: [] }
      if (date === doctorDay) entry.note = 'Doctor appointment in the morning'
      else if (rng.chance(0.06)) entry.note = NOTES[noteIndex++ % NOTES.length]
      entries.push(entry)
      workDates.push(date)
    }
  }

  // A few planned vacation days about two weeks ahead.
  let planned = firstWorkdayFrom(addDays(today, 14), false)
  for (let i = 0; i < 3; i++) {
    entries.push({ date: planned, intervals: [], absence: { type: 'vacation' }, allocations: [] })
    planned = firstWorkdayFrom(addDays(planned, 1), false)
  }
  return { entries, workDates }
}
