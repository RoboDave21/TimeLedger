/**
 * What one period of the SAP check shows: the rows (days that differ now,
 * plus days that differed when the statement was loaded and agree now -
 * shown as fixed, so undo brings them back as differences), the counts of
 * the summary line, whether everything agrees, and the days "Take all
 * times" and "Take all absences" would write. Days that differ (or differed) only in the kind of an
 * interval (office / home office, same times and credited time) are not rows:
 * they form one quiet group with "Take kinds from SAP".
 */
import {
  takeAllAbsences,
  takeAllKinds,
  takeAllTimes,
  takeAllValues,
  type DayCheck,
  type DayDiff,
  type PeriodCheck,
  type TransferCheck
} from '@shared/importers'
import type { IsoDate } from '@shared/types'

export interface SapRow {
  day: DayCheck
  /** Differed when loaded, agrees now. */
  fixed: boolean
  /** The differences when loaded (shown struck through on a fixed row). */
  wasDiffs: DayDiff[]
}

export interface SapPeriodModel {
  rows: SapRow[]
  /** Days that differ (or differed when loaded) only in the kind of intervals. */
  kindOnly: SapRow[]
  /** Every kind difference of those days is office against home office. */
  officeHomeOnly: boolean
  /** kindOnly = kind-only days not fixed yet; fixed counts rows and kind-only days. */
  counts: { checked: number; agree: number; differ: number; kindOnly: number; fixed: number }
  /** No differing day, nothing fixed, balances agree, every transfer settled, no missing payout, every core-time violation has its hint. */
  allAgree: boolean
  takeAll: ReturnType<typeof takeAllTimes>
  /** What "Take kinds from SAP" writes (the kind-only days not fixed yet). */
  takeKinds: ReturnType<typeof takeAllKinds>
  /** What "Take all absences from SAP" writes (days with the "take absence" fix). */
  takeAbsences: ReturnType<typeof takeAllAbsences>
  /** What "Take SAP values" writes (days with the "take SAP value" fix). */
  takeValues: ReturnType<typeof takeAllValues>
}

/** The differences a row shows: the current ones, or the ones when loaded on a fixed row. */
export function rowDiffs(row: SapRow): DayDiff[] {
  return row.fixed ? row.wasDiffs : row.day.diffs
}

const isKindOnly = (diffs: DayDiff[]): boolean =>
  diffs.length > 0 && diffs.every((d) => d.kind === 'intervalKind')

const OFFICE_HOME = new Set(['office', 'homeoffice'])

/**
 * A transfer needs nothing: covered by the payout setting (and not taken over
 * as a correction too), or there as a correction.
 */
export function transferSettled(t: TransferCheck): boolean {
  return t.byPayout ? t.correctionId === null : t.correctionId !== null
}

export function periodKey(check: { from: IsoDate; to: IsoDate }): string {
  return `${check.from}|${check.to}`
}

export function sapPeriodModel(
  check: PeriodCheck,
  initial: Readonly<Record<IsoDate, DayDiff[]>>
): SapPeriodModel {
  const all = check.days
    .filter((d) => d.differs || initial[d.date] !== undefined)
    .map((day) => ({ day, fixed: !day.differs, wasDiffs: initial[day.date] ?? [] }))
  const rows = all.filter((r) => !isKindOnly(rowDiffs(r)))
  const kindOnly = all.filter((r) => isKindOnly(rowDiffs(r)))
  const differ = rows.filter((r) => !r.fixed).length
  const openKinds = kindOnly.filter((r) => !r.fixed).length
  const fixed = all.length - differ - openKinds
  const officeHomeOnly = kindOnly.every((r) =>
    rowDiffs(r).every(
      (d) => d.kind === 'intervalKind' && OFFICE_HOME.has(d.sapKind) && OFFICE_HOME.has(d.appKind)
    )
  )
  const { flexStart, flexEnd, vacation } = check.balances
  const allAgree =
    all.length === 0 &&
    !flexStart.differs &&
    !flexEnd.differs &&
    !vacation.differs &&
    check.transfers.every(transferSettled) &&
    check.missingPayouts.every((m) => m.cancelId !== null) &&
    check.coreViolations.every((c) => c.appHint)
  const checked = check.days.length
  return {
    rows,
    kindOnly,
    officeHomeOnly,
    counts: { checked, agree: checked - differ - openKinds, differ, kindOnly: openKinds, fixed },
    allAgree,
    takeAll: takeAllTimes(check),
    takeKinds: takeAllKinds(check),
    takeAbsences: takeAllAbsences(check),
    takeValues: takeAllValues(check)
  }
}
