import type { IsoDate, StatementDay, StatementLabelKind } from '../../types'
import type { DayTableLine } from './dayLine'
import { labelKindOf, stampingKind, wholeDayKind } from './tokens'

/**
 * Builds one day of the day table from its lines: a new day, its stampings
 * (with kind and recognised label), its figures (they stand on the day's last
 * line) and, once all lines are read, what a day without stampings is.
 */

export function newDay(date: IsoDate, lineNo: number, provisional: boolean): StatementDay {
  return {
    date,
    lineNo,
    stampings: [],
    targetHc: null,
    creditedHc: null,
    workedUncutHc: null,
    flexHc: null,
    ...(provisional ? { provisional: true as const } : {})
  }
}

function addLabelKind(day: StatementDay, kind: StatementLabelKind): void {
  const kinds = (day.labelKinds ??= [])
  if (!kinds.includes(kind)) kinds.push(kind)
}

/**
 * A continuation line that holds only a recognised label ("Dienstreis" on a
 * line of its own): noted on the day. False when the label is not one of them.
 */
export function addLabelOnly(day: StatementDay, label: string): boolean {
  const kind = labelKindOf(label)
  if (!kind) return false
  addLabelKind(day, kind)
  return true
}

/** A stamping line (start known, end not before start). */
export function addStamping(day: StatementDay, parsed: DayTableLine): void {
  const label = parsed.label.trim()
  const labelKind = labelKindOf(label)
  if (labelKind) addLabelKind(day, labelKind)
  day.stampings.push({
    start: parsed.start!,
    end: parsed.end,
    label,
    kind: stampingKind(label),
    ...(labelKind ? { labelKind } : {})
  })
}

/** The figures of a line; the last line with a value wins. */
export function applyFigures(day: StatementDay, v: DayTableLine['values']): void {
  if (v.target !== undefined) day.targetHc = v.target
  if (v.credited !== undefined) day.creditedHc = v.credited
  if (v.workedUncut !== undefined) day.workedUncutHc = v.workedUncut
  if (v.flex !== undefined) day.flexHc = v.flex
}

/** After the last line: a day without stampings is a whole day when its label says so. */
export function completeDay(day: StatementDay): void {
  if (day.stampings.length > 0 || !day.dayLabel) return
  const kind = wholeDayKind(day.dayLabel, day)
  if (kind) day.wholeDay = kind
  const labelKind = labelKindOf(day.dayLabel)
  if (labelKind) addLabelKind(day, labelKind)
}
