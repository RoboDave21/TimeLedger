import type { DayContext } from '../../rules/context'
import { findCreditReason, type CreditReason } from '../../rules/creditReason'
import type { DayComputed } from '../../rules/dayComputation'
import type { DayEntry, Hc, IsoDate, StatementDay, TimeInterval } from '../../types'
import type { DayCheck, DayDiff, DayKindName, Span } from './checkTypes'
import { compareStampings } from './compareStampings'
import { ABSENCES, chooseFix } from './dayFix'
import { withCalendarHoliday } from './dayLabels'
import { dayFrameCut, frameCutReason } from './frameCut'

/**
 * One day: SAP time statement against the app. Compared are the stampings,
 * the credited time ("Ist.Z." vs Worked + credited absences), the flextime
 * change ("Glz" without the day's transfers vs the app's flextime change),
 * the target ("Sollz" vs the weekday schedule) and the kind of day. On a
 * public holiday SAP credits the target (8,50 / 8,50) while the app sets the
 * target to 0, so SAP's target is taken off its credit before comparing.
 * Rounding differences up to 0,01 h are ignored. A credited difference on a
 * day whose clock times agree names its reason (`rules/creditReason.ts`;
 * when no rule variant fits, SAP's own frame cut where it explains the gap).
 * Time credited by hand counts as the app's (it is part of Worked); a day
 * whose hand credit SAP confirms is marked `confirmsManual`.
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
  /** For the reason of a credited difference. */
  ctx: DayContext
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

/**
 * A public holiday on one side only (SAP with a target and no holiday label =
 * no holiday). A holiday SAP shows on a day without target (Easter Sunday, a
 * holiday on a weekend) changes nothing, so it is no difference.
 */
function holidayDiff(
  sap: StatementDay,
  sapKind: DayKindName,
  appKind: DayKindName,
  day: DayComputed
): DayDiff | null {
  const appHoliday = day.holiday !== undefined
  if (sapKind === 'holiday' && !appHoliday && (sap.targetHc ?? 0) > 0)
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

/**
 * Why SAP credited differently: only when the clock times agree (otherwise
 * they explain it) and the day has no taken-over value. On a day with time
 * credited by hand the reason is sought against the plain rules; when SAP
 * credits exactly the rules' value there is none to name (the row says "you
 * credited 30 min by hand"), and SAP's own frame cut is not used (it would be
 * compared with what is left after the credit).
 */
function creditReason(input: DayInput, diffs: DayDiff[], sapHc: Hc): CreditReason | null {
  const { sap, entry, day } = input
  const timesDiffer = diffs.some((d) =>
    ['extraInSap', 'extraInApp', 'times', 'intervalKind', 'missingTimes', 'notInSap'].includes(
      d.kind
    )
  )
  if (!sap || !entry || timesDiffer || day.isOverridden || sap.stampings.length === 0) return null
  const manual = day.manualCreditMin > 0
  if (manual && !differ(sapHc, day.ruleWorkedHc + day.absenceCreditHc)) return null
  const found = findCreditReason({
    date: input.date,
    entry,
    ctx: input.ctx,
    sapHc,
    coreViolationHc: input.coreViolationHc
  })
  if (found.kind !== 'unknown' || manual) return found
  const gap = sapHc - (day.workedHc + day.absenceCreditHc)
  return frameCutReason(dayFrameCut(sap, day), gap) ?? found
}

export function compareDay(raw: DayInput): DayCheck {
  // A day without stampings on one of the app's holidays is that holiday (dayLabels.ts).
  const input =
    raw.sap && raw.day.holiday ? { ...raw, sap: withCalendarHoliday(raw.sap, true) } : raw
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
        const reason = creditReason(input, diffs, sapCredited)
        diffs.push({
          kind: 'credited',
          appHc: appCredited,
          sapHc: sapCredited,
          ...(reason ? { reason } : {}),
          ...(day.manualCreditMin > 0 ? { manualMin: day.manualCreditMin } : {})
        })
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
  // SAP agrees with the rules plus the hand credit: the day becomes SAP's value.
  const confirmed =
    !differs && day.manualCreditMin > 0 && sapCredited !== null
      ? Math.max(0, sapCredited - day.absenceCreditHc)
      : null
  return {
    date: input.date,
    differs,
    sap,
    diffs,
    figure,
    fix,
    ...(noFix ? { noFix } : {}),
    coreViolationHc,
    frameCut,
    ...(confirmed !== null ? { confirmsManual: { workedHc: confirmed } } : {})
  }
}
