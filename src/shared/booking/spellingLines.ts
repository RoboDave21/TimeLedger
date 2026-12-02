import { spellingParts } from '../projects/spellings'
import type {
  BookingLine,
  Category,
  DateRange,
  Hc,
  IsoDate,
  Project,
  Settings,
  SubPosition
} from '../types'
import { bookingLine } from './line'

/**
 * The booking lines of one target in a period, with the receiver as SAP
 * spelled it then (`Project.spellings`: AG100123 until 03/2025, MAG100123
 * since). Usually one line. When the period spans a change of spelling and
 * hours fall on both sides, one line per spelling, each with the days it
 * holds (`spellingRange`) - "Copy for SAP" then gives two rows.
 */
export function targetLines(
  settings: Settings,
  label: string,
  project: Project,
  category: Category | undefined,
  sub: SubPosition | undefined,
  range: DateRange,
  entries: readonly { date: IsoDate; hc: Hc }[]
): BookingLine[] {
  const parts = spellingParts(project, range)
  const hcIn = (r: DateRange) =>
    entries.reduce((s, e) => (e.date >= r.from && e.date <= r.to ? s + e.hc : s), 0)
  const used = parts.filter((p) => hcIn(p.range) !== 0)
  if (used.length <= 1) {
    const total = entries.reduce((s, e) => s + e.hc, 0)
    const code = (used[0] ?? parts[parts.length - 1]).code
    return [bookingLine(settings, label, project, category, total, sub, code)]
  }
  return used.map((p) => ({
    ...bookingLine(settings, label, project, category, hcIn(p.range), sub, p.code),
    spellingRange: p.range
  }))
}

/** The key of a line in a table: its target, and its first day when the period has two spellings. */
export function lineKeyOf(
  line: Pick<BookingLine, 'projectId' | 'subPositionId' | 'spellingRange'>
): string {
  const target = line.subPositionId ? `${line.projectId}/${line.subPositionId}` : line.projectId
  return line.spellingRange ? `${target}@${line.spellingRange.from}` : target
}
