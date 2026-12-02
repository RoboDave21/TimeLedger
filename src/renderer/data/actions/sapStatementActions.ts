import {
  payoutSkipMonth,
  takeAbsenceEntry,
  takeKindsEntry,
  takeTimesEntry,
  takeValueEntry,
  transferCorrection,
  type KindChange,
  type MissingPayout,
  type SapValue
} from '@shared/importers'
import { getDayEntry } from '@shared/rules'
import type { AbsenceType, Hc, IsoDate, StatementTransfer, TimeInterval } from '@shared/types'
import { batch } from '../history'
import { getData } from '../store'
import { applyDayEntries } from './dayActions'
import { addAdjustment, removeAdjustment } from './ledgerActions'
import { setPayoutSkipped, updateSettings } from './settingsActions'
import { ABSENCE_TYPES, assertDate, assertHc } from './validate'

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

/**
 * Makes one or more days a whole-day absence as SAP shows it; project hours
 * and the note stay. Days that have clock times by now are skipped (nothing
 * is overwritten silently). One undo step.
 */
export function takeSapAbsences(days: { date: IsoDate; type: AbsenceType }[]): boolean {
  const data = getData()
  const entries = days.flatMap((d) => {
    if (!ABSENCE_TYPES.includes(d.type)) throw new Error(`Unknown absence type: ${d.type}`)
    const entry = getDayEntry(data, d.date)
    return (entry?.intervals.length ?? 0) > 0 ? [] : [takeAbsenceEntry(d.date, entry, d.type)]
  })
  const label = days.length === 1 ? 'sapTakeAbsence' : 'sapTakeAllAbsences'
  return entries.length > 0 && applyDayEntries(entries, label)
}

/**
 * Stores the worked hours that make the app credit what SAP credits
 * (workedOverrideHc), and SAP's core-time violation when it explains the gap
 * (the day then names it as the reason). A credit by hand on that day is
 * replaced: SAP's value counts.
 */
export function takeSapValue(date: IsoDate, workedHc: Hc, coreTimeHc?: Hc): boolean {
  return takeSapValues([{ date, workedHc, ...(coreTimeHc !== undefined ? { coreTimeHc } : {}) }])
}

/** "Take all SAP values" (several days, one undo step); one day = "Take SAP value". */
export function takeSapValues(values: readonly SapValue[]): boolean {
  return writeSapValues(values, values.length === 1 ? 'sapTakeValue' : 'sapTakeAllValues')
}

/**
 * Days whose credit by hand SAP credits the same: they become SAP's value
 * without a click when the statement is checked (one undo step).
 */
export function confirmManualCredits(values: readonly SapValue[]): boolean {
  return writeSapValues(values, 'sapConfirmManual')
}

function writeSapValues(
  values: readonly SapValue[],
  label: 'sapTakeValue' | 'sapTakeAllValues' | 'sapConfirmManual'
): boolean {
  if (values.length === 0) return false
  const data = getData()
  const entries = values.map((v) => {
    assertDate(v.date)
    assertHc(v.workedHc, 'Worked hours')
    if (v.coreTimeHc !== undefined) assertHc(v.coreTimeHc, 'Core-time violation')
    return takeValueEntry(v.date, getDayEntry(data, v.date), v)
  })
  return applyDayEntries(entries, label)
}

/** Adds SAP's flextime transfer as a flextime correction of the same date and amount. */
export function takeSapTransfer(transfer: StatementTransfer): string {
  return batch('sapTakeTransfer', () => addAdjustment('flextime', transferCorrection(transfer)))
}

/** Cancels the monthly payout of one month end SAP did not book: that month is skipped. */
export function cancelSapPayout(missing: MissingPayout): boolean {
  return setPayoutSkipped(payoutSkipMonth(missing), true, 'sapCancelPayout')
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
