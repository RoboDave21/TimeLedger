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

/**
 * A day on a business trip: passive travel time (on the train) there and
 * back, work at the site in between.
 */
const BUSINESS_TRIP_DAY: TimeInterval[] = [
  { start: 6 * 60 + 50, end: 7 * 60 + 55, kind: 'passiveTravel' },
  { start: 8 * 60, end: 12 * 60, kind: 'businessTrip', note: 'Site visit Plant Alpha' },
  { start: 12 * 60 + 30, end: 16 * 60 + 45, kind: 'businessTrip' },
  { start: 16 * 60 + 50, end: 18 * 60 + 10, kind: 'passiveTravel' }
]

/**
 * Days that show the "Uncredited time" collection and the core-time hint:
 * work before 06:45 / after 19:00, and a long lunch that leaves 13:30-13:52
 * of the core time open. Offsets in days before today (the next Mon-Thu that
 * is still free is used).
 */
const SPECIAL_DAYS: { offset: number; intervals: TimeInterval[] }[] = [
  {
    offset: -5,
    intervals: [interval(8 * 60 + 15, 12 * 60, false), interval(12 * 60 + 30, 19 * 60 + 25, false)]
  },
  {
    offset: -8,
    intervals: [
      interval(7 * 60 + 40, 11 * 60 + 45, false),
      interval(13 * 60 + 52, 16 * 60 + 40, false)
    ]
  },
  {
    offset: -12,
    intervals: [
      interval(6 * 60 + 20, 11 * 60 + 45, false),
      interval(12 * 60 + 15, 16 * 60 + 10, false)
    ]
  },
  {
    offset: -26,
    intervals: [
      interval(6 * 60 + 35, 11 * 60 + 30, false),
      interval(12 * 60, 16 * 60, false),
      interval(17 * 60 + 30, 19 * 60 + 40, true)
    ]
  }
]

const NOTES = [
  'Site visit Plant Alpha',
  'Workshop with supplier',
  'Team offsite planning',
  'Review meeting ran late'
]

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
  const taken = new Set([flextimeDay, sickDay, doctorDay])
  // A business trip and a whole day of training a little over two weeks ago.
  const freeFrom = (d: IsoDate): IsoDate => {
    let x = firstWorkdayFrom(d, true)
    while (taken.has(x)) x = firstWorkdayFrom(addDays(x, 1), true)
    taken.add(x)
    return x
  }
  const businessTripDay = freeFrom(addDays(today, -16))
  const trainingDay = freeFrom(addDays(today, -18))
  const special = new Map<IsoDate, TimeInterval[]>()
  for (const s of SPECIAL_DAYS) {
    let date = firstWorkdayFrom(addDays(today, s.offset), true)
    while (taken.has(date)) date = firstWorkdayFrom(addDays(date, 1), true)
    if (date > yesterday) continue
    taken.add(date)
    special.set(date, s.intervals)
  }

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
    } else if (date === trainingDay) {
      // Draws from the generator like a working day, so the other days stay the same.
      longDay(rng)
      entries.push({ date, intervals: [], absence: { type: 'training' }, allocations: [] })
    } else {
      const generated =
        date === doctorDay ? DOCTOR_DAY : weekdayIndex(date) === 4 ? shortDay(rng) : longDay(rng)
      // Special days still draw from the generator, so the other days stay the same.
      const intervals =
        special.get(date) ?? (date === businessTripDay ? BUSINESS_TRIP_DAY : generated)
      const entry: DayEntry = {
        date,
        intervals: intervals.map((iv) => ({ ...iv })),
        allocations: []
      }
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
