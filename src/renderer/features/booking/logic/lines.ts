/**
 * Shaping the booking table for display: the text override, the columns it
 * shows, and the days (and whole-week entries) behind each line.
 */
import { SAP_COLUMNS } from '@shared/booking'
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

/**
 * The table's columns: the project name (never copied), then the SAP columns
 * "Copy for SAP" fills, in SAP order (one switched off is copied empty).
 */
export function visibleColumns(booking: BookingSettings): BookingColumn[] {
  return ['name', ...SAP_COLUMNS.filter((c) => booking.copyColumns.includes(c))]
}

/**
 * The items behind one line (its target: project, or project + sub-position;
 * only its days when the period has two spellings of the receiver), by date;
 * week-level items after the day item of the same date.
 */
export function sourcesOf(items: readonly BookedItem[], line: BookingLine): BookedItem[] {
  const key = targetKey(line)
  const range = line.spellingRange
  return items
    .filter((i) => targetKey(i) === key && (!range || (i.date >= range.from && i.date <= range.to)))
    .sort((a, b) =>
      a.date < b.date ? -1 : a.date > b.date ? 1 : (a.scope ? 1 : 0) - (b.scope ? 1 : 0)
    )
}

/** Hours written the way "Copy for SAP" writes them (separator from the settings, no trailing zeros). */
export function sapHours(hc: Hc, booking: BookingSettings): string {
  return formatHc(hc, { separator: booking.decimalSeparator, trimZeros: true })
}
