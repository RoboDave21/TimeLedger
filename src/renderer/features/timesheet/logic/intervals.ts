/**
 * Helpers for editing the clock intervals of a day in the day panel: defaults
 * for a new line, per-line validation messages (language first), and finding
 * the day to copy times from.
 */
import { addDays } from '@shared/calendar'
import type {
  ClockMinutes,
  DayEntry,
  IntervalKind,
  IsoDate,
  Language,
  TimeInterval
} from '@shared/types'
import { formatClock } from '@shared/util'
import { translate } from '@renderer/i18n'

/** Start of the first interval of an empty day. */
export const DEFAULT_START: ClockMinutes = 7 * 60 + 30

/** Kinds a new line keeps from the line before (after passive travel the business trip goes on). */
const NEXT_KIND: Partial<Record<IntervalKind, IntervalKind>> = {
  homeoffice: 'homeoffice',
  businessTrip: 'businessTrip',
  passiveTravel: 'businessTrip',
  training: 'training'
}

/**
 * A new interval appended after the existing ones: it starts where the last
 * one ended (07:30 on an empty day) and keeps the last one's kind of work, so
 * a home office day stays home office (a business trip stays one, also after
 * a line of passive travel time). The end is open until the user types it.
 */
export function newInterval(existing: readonly TimeInterval[]): TimeInterval {
  const last = existing[existing.length - 1]
  if (!last) return { start: DEFAULT_START, end: null, kind: 'office' }
  const kind: IntervalKind = NEXT_KIND[last.kind] ?? 'office'
  return { start: last.end ?? last.start, end: null, kind }
}

/** Messages per interval (same order as the input); empty array = fine. */
export function intervalProblems(lang: Language, intervals: readonly TimeInterval[]): string[][] {
  return intervals.map((iv, i) => {
    const out: string[] = []
    if (iv.end === null) out.push(translate(lang, 'day.problems.noEnd'))
    else if (iv.end <= iv.start) out.push(translate(lang, 'day.problems.endsBefore'))
    else {
      for (let j = 0; j < intervals.length; j++) {
        const other = intervals[j]
        if (j === i || other.end === null || other.end <= other.start) continue
        if (iv.start < other.end && other.start < iv.end) {
          const params = { from: formatClock(other.start), to: formatClock(other.end) }
          out.push(translate(lang, 'day.problems.overlaps', params))
        }
      }
    }
    return out
  })
}

/** How far back "Copy times from previous working day" looks. */
const COPY_LOOKBACK_DAYS = 31

/** The latest day before `date` that has clock intervals (within a month), if any. */
export function previousDayWithTimes(
  date: IsoDate,
  getEntry: (date: IsoDate) => DayEntry | undefined
): DayEntry | undefined {
  for (let i = 1; i <= COPY_LOOKBACK_DAYS; i++) {
    const entry = getEntry(addDays(date, -i))
    if (entry && entry.intervals.length > 0) return entry
  }
  return undefined
}

/** Compact text of the intervals: "07:10-11:42 / 12:07-16:41" (open end shown as "..."). */
export function intervalsText(intervals: readonly TimeInterval[]): string {
  return intervals
    .map((iv) => `${formatClock(iv.start)}-${iv.end === null ? '...' : formatClock(iv.end)}`)
    .join(' / ')
}
