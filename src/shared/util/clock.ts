import type { ClockMinutes, ClockRange, Minutes } from '../types'

/** Formatting and parsing of clock times (ClockMinutes) and durations (Minutes). */

function pad2(n: number): string {
  return String(n).padStart(2, '0')
}

/** 450 -> "07:30". */
export function formatClock(min: ClockMinutes): string {
  return `${pad2(Math.floor(min / 60))}:${pad2(min % 60)}`
}

/** Spans of the day as "06:20-11:45, 12:15-16:10" (the same in both languages). */
export function formatClockRanges(ranges: readonly ClockRange[]): string {
  return ranges.map((r) => `${formatClock(r.start)}-${formatClock(r.end)}`).join(', ')
}

function toClock(h: number, m: number): ClockMinutes | null {
  if (!Number.isInteger(h) || !Number.isInteger(m)) return null
  if (h < 0 || h > 23 || m < 0 || m > 59) return null
  return h * 60 + m
}

/**
 * Parses a typed clock time. Accepts "7:30", "07:30", "7.30", "7,30" (h.mm),
 * "730", "0730" and "7" (-> 07:00). Returns null for anything invalid.
 */
export function parseClockInput(text: string): ClockMinutes | null {
  const t = text.trim()
  const sep = /^(\d{1,2})[:.,](\d{2})$/.exec(t)
  if (sep) return toClock(Number(sep[1]), Number(sep[2]))
  if (/^\d{1,2}$/.test(t)) return toClock(Number(t), 0)
  if (/^\d{3,4}$/.test(t)) return toClock(Number(t.slice(0, -2)), Number(t.slice(-2)))
  return null
}

/** Duration as h:mm: 65 -> "1:05", -5 -> "-0:05". */
export function formatDuration(min: Minutes): string {
  const abs = Math.abs(Math.round(min))
  const body = `${Math.floor(abs / 60)}:${pad2(abs % 60)}`
  return min < 0 && abs > 0 ? `-${body}` : body
}
