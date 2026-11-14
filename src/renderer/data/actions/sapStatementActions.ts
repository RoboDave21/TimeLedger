import {
  payoutCancelCorrection,
  takeKindsEntry,
  takeTimesEntry,
  transferCorrection,
  type KindChange,
  type MissingPayout
} from '@shared/importers'
import { getDayEntry } from '@shared/rules'
import type { Hc, IsoDate, StatementTransfer, TimeInterval } from '@shared/types'
import { batch } from '../history'
import { getData } from '../store'
import { applyDayEntries, updateDay } from './dayActions'
import { addAdjustment, removeAdjustment } from './ledgerActions'
import { updateSettings } from './settingsActions'
import { assertDate, assertHc } from './validate'

/**
 * The fixes of the SAP time statement check (Import screen). Each click is
 * one undo step; nothing is written without a click.
 */

/** Replaces the clock intervals of one or more days with SAP's stampings; project hours stay. */
export function takeSapTimes(days: { date: IsoDate; intervals: TimeInterval[] }[]): boolean {
  const data = getData()
  const entries = days.map((d) => takeTimesEntry(d.date, getDayEntry(data, d.date), d.intervals))
  return applyDayEntries(entries, days.length === 1 ? 'sapTakeTimes' : 'sapTakeAllTimes')
}

/**
 * Changes only the kind of the matching intervals (same start and end) on days
 * that differ from SAP only in the kind; times, notes and project hours stay.
 * Days without stored data are skipped. One undo step.
 */
export function takeSapKinds(days: { date: IsoDate; changes: KindChange[] }[]): boolean {
  const data = getData()
  const entries = days.flatMap((d) => {
    const entry = getDayEntry(data, d.date)
    return entry ? [takeKindsEntry(entry, d.changes)] : []
  })
  return entries.length > 0 && applyDayEntries(entries, 'sapTakeKinds')
}

/** Stores the worked hours that make the app credit what SAP credits (workedOverrideHc). */
export function takeSapValue(date: IsoDate, workedHc: Hc): boolean {
  assertHc(workedHc, 'Worked hours')
  return updateDay(date, (e) => ({ ...e, workedOverrideHc: workedHc }), 'sapTakeValue')
}

/** Adds SAP's flextime transfer as a flextime correction of the same date and amount. */
export function takeSapTransfer(transfer: StatementTransfer): string {
  return batch('sapTakeTransfer', () => addAdjustment('flextime', transferCorrection(transfer)))
}

/** Cancels the monthly payout of one month end SAP did not book: a correction of +hours that day. */
export function cancelSapPayout(missing: MissingPayout, note: string): string {
  return batch('sapCancelPayout', () =>
    addAdjustment('flextime', payoutCancelCorrection(missing, note))
  )
}

/** Deletes a flextime correction that the monthly payout already covers (it counted twice). */
export function removeDoubledCorrection(id: string): boolean {
  return batch('sapRemoveCorrection', () => removeAdjustment('flextime', id))
}

/** Starts the flextime balance at a period start with SAP's balance before the period. */
export function takeSapStartValue(startDate: IsoDate, startBalanceHc: Hc): boolean {
  assertDate(startDate)
  assertHc(startBalanceHc, 'Start balance', true)
  return updateSettings(
    (s) => ({ ...s, flextime: { ...s.flextime, startDate, startBalanceHc } }),
    'sapTakeStartValue'
  )
}

/**
 * Sets the carry-over into the vacation year starting in `startYear` (from the
 * SAP check: so the remaining vacation at a period end equals SAP's). 0 removes it.
 */
export function takeSapCarryOver(startYear: number, carryOverHc: Hc): boolean {
  if (!Number.isInteger(startYear)) throw new Error(`Invalid year: ${startYear}`)
  assertHc(carryOverHc, 'Carry-over', true)
  return updateSettings((s) => {
    const next = { ...s.vacation.carryOverHcByYear }
    if (carryOverHc === 0) delete next[String(startYear)]
    else next[String(startYear)] = carryOverHc
    return { ...s, vacation: { ...s.vacation, carryOverHcByYear: next } }
  }, 'sapTakeCarryOver')
}
