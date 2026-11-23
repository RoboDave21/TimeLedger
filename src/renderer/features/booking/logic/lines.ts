/**
 * Shaping the booking table for display: the text override, the columns that
 * are copied, and the days (and whole-week entries) behind each line.
 */
import { BOOKING_COLUMNS } from '@shared/booking'
import { targetKey } from '@shared/projects'
import type { BookedItem, BookingColumn, BookingLine, BookingSettings, Hc } from '@shared/types'
import { formatHc } from '@shared/util'

/** Line breaks and runs of spaces become one space; the result is trimmed. */
export function cleanOverride(text: string): string {
  return text.replace(/\s+/g, ' ').trim()
}

/** Replaces the text of every line when an override is given (no project-name suffix then). */
export function applyTextOverride(lines: BookingLine[], override: string): BookingLine[] {
  const text = cleanOverride(override)
  if (text === '') return lines
  return lines.map((l) => ({ ...l, text }))
}

/** The columns "Copy for SAP" copies, in SAP order. */
export function visibleColumns(booking: BookingSettings): BookingColumn[] {
  return BOOKING_COLUMNS.filter((c) => booking.copyColumns.includes(c))
}

/**
 * The items behind one line (its target key: project, or project +
 * sub-position), by date; week-level items after the day item of the same date.
 */
export function sourcesOf(items: readonly BookedItem[], key: string): BookedItem[] {
  return items
    .filter((i) => targetKey(i) === key)
    .sort((a, b) =>
      a.date < b.date ? -1 : a.date > b.date ? 1 : (a.scope ? 1 : 0) - (b.scope ? 1 : 0)
    )
}

/** Hours written the way "Copy for SAP" writes them (separator from the settings, no trailing zeros). */
export function sapHours(hc: Hc, booking: BookingSettings): string {
  return formatHc(hc, { separator: booking.decimalSeparator, trimZeros: true })
}
