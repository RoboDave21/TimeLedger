import type { DayComputed } from '../../rules/dayComputation'
import type { DayEntry, Hc, IsoDate, StatementDay, TimeInterval } from '../../types'
import type { DayCheck, DayDiff, DayKindName, Span } from './checkTypes'
import { compareStampings } from './compareStampings'
import { ABSENCES, chooseFix } from './dayFix'
import { dayFrameCut, frameCutDiff } from './frameCut'

/**
 * One day: SAP time statement against the app. Compared are the stampings,
 * the credited time ("Ist.Z." vs Worked + credited absences), the flextime
 * change ("Glz" without the day's transfers vs the app's flextime change),
 * the target ("Sollz" vs the weekday schedule) and the kind of day. On a
 * public holiday SAP credits the target (8,50 / 8,50) while the app sets the
 * target to 0, so SAP's target is taken off its credit before comparing.
 * Rounding differences up to 0,01 h are ignored.
 */

export const TOLERANCE_HC = 1

export interface DayInput {
  date: IsoDate
  sap: StatementDay | null
  entry: DayEntry | undefined
  day: DayComputed
  /** Sum of SAP's flextime transfers dated on this day. */
  transferHc: Hc
  /** Hours of SAP's core-time violation on this day (0 = none). */
  coreViolationHc: Hc
}

const differ = (a: Hc, b: Hc): boolean => Math.abs(a - b) > TOLERANCE_HC

function sapKindOf(sap: StatementDay): DayKindName {
  return sap.wholeDay ?? (sap.stampings.length > 0 ? 'work' : 'none')
}

/** The app's kind of day; a public holiday is handled apart (see holidayDiff). */
function appKindOf(entry: DayEntry | undefined): DayKindName {
  const absence = entry?.absence
  if (absence && absence.hc === undefined)
    return absence.type === 'otherPaid' ? 'other' : absence.type
  return (entry?.intervals.length ?? 0) > 0 ? 'work' : 'none'
}

/** A public holiday on one side only (SAP with a target and no holiday label = no holiday). */
function holidayDiff(
  sap: StatementDay,
  sapKind: DayKindName,
  appKind: DayKindName,
  day: DayComputed
): DayDiff | null {
  const appHoliday = day.holiday !== undefined
  if (sapKind === 'holiday' && !appHoliday)
    return {
      kind: 'dayKind',
      sap: 'holiday',
      app: appKind,
      ...(sap.dayLabel ? { sapLabel: sap.dayLabel } : {})
    }
  if (appHoliday && sapKind !== 'holiday' && (sap.targetHc ?? 0) > 0)
    return { kind: 'dayKind', sap: sapKind, app: 'holiday' }
  return null
}

/**
 * Whole-day absences: vacation in one but not the other. An unknown SAP label
 * is not compared (SAP's whole day of training is such a label: its credited
 * time tells, see absenceFix.ts).
 */
function absenceDiffers(sap: DayKindName, app: DayKindName): boolean {
  if (sap === app || sap === 'other' || sap === 'holiday') return false
  return ABSENCES.includes(sap) || ABSENCES.includes(app)
}

const spans = (list: readonly { start: number; end: number | null }[]): Span[] =>
  list.map((x) => ({ start: x.start, end: x.end }))

function intervalDiffs(sap: StatementDay, intervals: readonly TimeInterval[]): DayDiff[] {
  if (sap.stampings.length > 0 && intervals.length === 0)
    return [{ kind: 'missingTimes', ranges: spans(sap.stampings) }]
  if (sap.stampings.length === 0 && intervals.length > 0)
    return [{ kind: 'notInSap', ranges: spans(intervals) }]
  return compareStampings(sap.stampings, intervals)
}

export function compareDay(input: DayInput): DayCheck {
  const { sap, entry, day, transferHc, coreViolationHc } = input
  const intervals = entry?.intervals ?? []
  const appCredited = day.workedHc + day.absenceCreditHc
  const appFlex = day.flexDeltaHc
  const appKind = appKindOf(entry)
  const diffs: DayDiff[] = []
  const frameCut = dayFrameCut(sap, day)
  let sapCredited: Hc | null = null
  let sapFlex: Hc | null = null

  if (!sap) {
    if (intervals.length > 0) diffs.push({ kind: 'notInSap', ranges: spans(intervals) })
    else if (appKind !== 'none') diffs.push({ kind: 'dayKind', sap: 'none', app: appKind })
  } else {
    const sapKind = sapKindOf(sap)
    diffs.push(...intervalDiffs(sap, intervals))
    const holiday = holidayDiff(sap, sapKind, appKind, day)
    if (holiday) diffs.push(holiday)
    else if (absenceDiffers(sapKind, appKind))
      diffs.push({
        kind: 'dayKind',
        sap: sapKind,
        app: appKind,
        ...(sap.dayLabel ? { sapLabel: sap.dayLabel } : {})
      })
    else if (
      sapKind === 'none' &&
      !day.hasData &&
      ((sap.creditedHc ?? 0) !== 0 || (sap.flexHc ?? 0) !== 0)
    )
      diffs.push({ kind: 'emptyInApp' })

    if (sap.creditedHc !== null) {
      const holidayCredit = sapKind === 'holiday' ? (sap.targetHc ?? 0) : 0
      sapCredited = sap.creditedHc - holidayCredit
      if (differ(sapCredited, appCredited)) {
        diffs.push({ kind: 'credited', appHc: appCredited, sapHc: sapCredited })
        const cut = frameCutDiff(frameCut, sapCredited - appCredited)
        if (cut) diffs.push(cut)
      }
    }
    if (sap.flexHc !== null) {
      sapFlex = sap.flexHc - transferHc
      const creditedGap = sapCredited !== null ? sapCredited - appCredited : 0
      const flexGap = sapFlex - appFlex
      if (coreViolationHc > 0 && !differ(flexGap - creditedGap, -coreViolationHc))
        diffs.push({ kind: 'coreTime', hc: coreViolationHc })
      else if (differ(flexGap, creditedGap))
        diffs.push({ kind: 'flextime', appHc: appFlex, sapHc: sapFlex, transferHc })
    }
    if (sap.targetHc !== null && differ(sap.targetHc, day.scheduleHc))
      diffs.push({ kind: 'target', appHc: day.scheduleHc, sapHc: sap.targetHc })
  }

  const showFlex =
    !diffs.some((d) => d.kind === 'credited') &&
    diffs.some((d) => d.kind === 'flextime' || d.kind === 'coreTime' || d.kind === 'target')
  const figure = showFlex
    ? { kind: 'flextime' as const, appHc: appFlex, sapHc: sapFlex }
    : { kind: 'credited' as const, appHc: appCredited, sapHc: sapCredited }
  const differs = diffs.length > 0
  const { fix, noFix } = differs ? chooseFix(input, diffs, appKind, sapCredited) : { fix: null }
  return {
    date: input.date,
    differs,
    sap,
    diffs,
    figure,
    fix,
    ...(noFix ? { noFix } : {}),
    coreViolationHc,
    frameCut
  }
}
