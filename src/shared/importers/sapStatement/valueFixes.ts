import type { DayEntry, Hc, IsoDate } from '../../types'
import type { PeriodCheck } from './checkTypes'

/**
 * SAP's credited value on a day: "Take SAP value" (one day or all of a
 * period) and the silent confirmation of time credited by hand that SAP
 * credits the same. All store SAP's value as the day's taken-over value and
 * drop the credit by hand: SAP's value is what counts from then on.
 */

export interface SapValue {
  date: IsoDate
  workedHc: Hc
  /** SAP's core-time violation, kept with the value when it explains the gap. */
  coreTimeHc?: Hc
}

/** The day with SAP's value; the hand credit (if any) is replaced by it. */
export function takeValueEntry(date: IsoDate, entry: DayEntry | undefined, v: SapValue): DayEntry {
  const base: DayEntry = entry ?? { date, intervals: [], allocations: [] }
  const { manualCredit: _replaced, ...rest } = base
  return {
    ...rest,
    workedOverrideHc: v.workedHc,
    workedOverrideSource: 'sapStatement',
    ...(v.coreTimeHc !== undefined ? { workedOverrideCoreTimeHc: v.coreTimeHc } : {})
  }
}

/** Every "Take SAP value" fix of a period, for "Take all SAP values". */
export function takeAllValues(check: PeriodCheck): SapValue[] {
  const out: SapValue[] = []
  for (const day of check.days) {
    const fix = day.fix
    if (!day.differs || fix?.kind !== 'takeValue') continue
    out.push({
      date: day.date,
      workedHc: fix.workedHc,
      ...(fix.coreTimeHc !== undefined ? { coreTimeHc: fix.coreTimeHc } : {})
    })
  }
  return out
}

/** Days of the checked periods whose hand credit SAP confirms (it credits the same). */
export function confirmedManualCredits(checks: readonly PeriodCheck[]): SapValue[] {
  return checks.flatMap((c) =>
    c.days.flatMap((d) =>
      d.confirmsManual ? [{ date: d.date, workedHc: d.confirmsManual.workedHc }] : []
    )
  )
}
