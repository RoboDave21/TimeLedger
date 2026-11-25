import type { Hc, StatementDay, TimeInterval } from '../../types'
import type { DayDiff, DayFix, DayKindName, KindChange, NoFixReason } from './checkTypes'
import { absenceFix } from './absenceFix'
import type { DayInput } from './compareDay'

/**
 * Which fix a differing day of the SAP check gets, or why none: take the
 * absence (SAP shows a whole-day absence, see absenceFix.ts), take the kinds
 * (only the kind differs), take the times (stampings differ), take SAP's
 * value (only the credited time differs), or a reason for the screen.
 */

/** The kinds of day that are a whole-day absence (or a whole day of training). */
export const ABSENCES: readonly DayKindName[] = [
  'vacation',
  'sick',
  'flextime',
  'shortTime',
  'training',
  'other'
]

/** The day's stampings as app intervals (kinds from the labels, unknown labels kept as note). */
export function stampingIntervals(sap: StatementDay): TimeInterval[] {
  return sap.stampings.map((s) =>
    s.kind === null
      ? { start: s.start, end: s.end, kind: 'office', ...(s.label ? { note: s.label } : {}) }
      : { start: s.start, end: s.end, kind: s.kind }
  )
}

/**
 * A day that differs only in the kind of intervals (same start and end, same
 * credited time - otherwise `credited` is among the differences too): the new
 * kinds. The screen groups these days instead of listing them.
 */
function kindChanges(diffs: DayDiff[]): KindChange[] {
  return diffs.flatMap((d) =>
    d.kind === 'intervalKind' ? [{ start: d.range.start, end: d.range.end, kind: d.sapKind }] : []
  )
}

/** Which fix fits, or why none does. */
export function chooseFix(
  input: DayInput,
  diffs: DayDiff[],
  appKind: DayKindName,
  sapCredited: Hc | null
): { fix: DayFix | null; noFix?: NoFixReason } {
  const { sap, day } = input
  const has = (...kinds: DayDiff['kind'][]): boolean => diffs.some((d) => kinds.includes(d.kind))
  const timesDiffer = has('extraInSap', 'extraInApp', 'times', 'intervalKind', 'missingTimes')
  if (!sap || has('notInSap', 'emptyInApp')) return { fix: null, noFix: 'openDay' }
  const absence = absenceFix(input)
  if (absence) return { fix: absence }
  // A holiday on one side only does not block taking the times (the holiday list may differ).
  if (diffs.some((d) => d.kind === 'dayKind' && d.app !== 'holiday'))
    return { fix: null, noFix: 'dayKind' }
  if (diffs.every((d) => d.kind === 'intervalKind'))
    return { fix: { kind: 'takeKinds', changes: kindChanges(diffs) } }
  if (timesDiffer) {
    if (ABSENCES.includes(appKind)) return { fix: null, noFix: 'absenceConflict' }
    return { fix: { kind: 'takeTimes', intervals: stampingIntervals(sap) } }
  }
  if (has('credited') && sapCredited !== null) {
    if (sap.stampings.length === 0) return { fix: null, noFix: 'noStampings' }
    const workedHc = sapCredited - day.absenceCreditHc
    if (workedHc < 0) return { fix: null, noFix: 'negative' }
    const reason = diffs.find((d) => d.kind === 'credited')?.reason
    if (reason?.kind === 'coreTime')
      return { fix: { kind: 'takeValue', workedHc, coreTimeHc: reason.hc } }
    return { fix: { kind: 'takeValue', workedHc } }
  }
  if (has('coreTime')) return { fix: null, noFix: 'coreTime' }
  if (has('target')) return { fix: null, noFix: 'target' }
  return { fix: null, noFix: 'openDay' }
}
