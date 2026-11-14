/**
 * What one period of the SAP check shows: the rows (days that differ now,
 * plus days that differed when the statement was loaded and agree now -
 * shown as fixed, so undo brings them back as differences), the counts of
 * the summary line, whether everything agrees, and the days "Take all
 * times" would write.
 */
import {
  takeAllTimes,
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
  counts: { checked: number; agree: number; differ: number; fixed: number }
  /** No differing day, nothing fixed, balances agree, every transfer settled, no missing payout, every core-time violation has its hint. */
  allAgree: boolean
  takeAll: ReturnType<typeof takeAllTimes>
}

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
  const rows = check.days
    .filter((d) => d.differs || initial[d.date] !== undefined)
    .map((day) => ({ day, fixed: !day.differs, wasDiffs: initial[day.date] ?? [] }))
  const differ = rows.filter((r) => !r.fixed).length
  const fixed = rows.length - differ
  const { flexStart, flexEnd, vacation } = check.balances
  const allAgree =
    rows.length === 0 &&
    !flexStart.differs &&
    !flexEnd.differs &&
    !vacation.differs &&
    check.transfers.every(transferSettled) &&
    check.missingPayouts.every((m) => m.cancelId !== null) &&
    check.coreViolations.every((c) => c.appHint)
  return {
    rows,
    counts: { checked: check.days.length, agree: check.days.length - differ, differ, fixed },
    allAgree,
    takeAll: takeAllTimes(check)
  }
}
