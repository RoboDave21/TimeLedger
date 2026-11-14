import { takeTimesEntry, transferCorrection } from '@shared/importers'
import { getDayEntry } from '@shared/rules'
import type { Hc, IsoDate, StatementTransfer, TimeInterval } from '@shared/types'
import { batch } from '../history'
import { getData } from '../store'
import { applyDayEntries, updateDay } from './dayActions'
import { addAdjustment } from './ledgerActions'
import { assertHc } from './validate'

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

/** Stores the worked hours that make the app credit what SAP credits (workedOverrideHc). */
export function takeSapValue(date: IsoDate, workedHc: Hc): boolean {
  assertHc(workedHc, 'Worked hours')
  return updateDay(date, (e) => ({ ...e, workedOverrideHc: workedHc }), 'sapTakeValue')
}

/** Adds SAP's flextime transfer as a flextime correction of the same date and amount. */
export function takeSapTransfer(transfer: StatementTransfer): string {
  return batch('sapTakeTransfer', () => addAdjustment('flextime', transferCorrection(transfer)))
}
