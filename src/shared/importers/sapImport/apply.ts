import type { Adjustment, AppData, DayEntry, Settings } from '../../types'
import { newId } from '../../util/id'
import { hasAnyData } from './days'
import { applyHolidayChanges } from './holidays'
import { mergeSapBalances } from './sapBalances'
import type { SapImportPlan, SapImportTexts } from './types'

/**
 * Writes a plan into the app data, as one step (the store makes it one undo
 * step): the filled days (a date that has data by now is left alone), the
 * public holidays, the flextime start, payout rows, months without payout and
 * corrections, the vacation year start, carry-overs and corrections, and
 * SAP's monthly balances. Unchanged documents and years keep their object
 * identity. Importing the same files again plans nothing new, so applying it
 * changes nothing.
 */

/** The entries stored into their years; a date that already has data keeps it. */
export function withEntries(data: AppData, entries: readonly DayEntry[]): AppData {
  if (entries.length === 0) return data
  const days = { ...data.days }
  const copied = new Set<string>()
  for (const e of entries) {
    const year = e.date.slice(0, 4)
    if (hasAnyData(days[year]?.[e.date])) continue
    if (!copied.has(year)) {
      days[year] = { ...(days[year] ?? {}) }
      copied.add(year)
    }
    days[year]![e.date] = e
  }
  return copied.size === 0 ? data : { ...data, days }
}

function withSettings(settings: Settings, plan: SapImportPlan): Settings {
  let next = settings
  const flex = plan.flextime
  if (flex) {
    next = {
      ...next,
      flextime: {
        ...next.flextime,
        startDate: flex.startDate,
        startBalanceHc: flex.startBalanceHc,
        payouts: flex.payouts,
        payoutSkips: flex.payoutSkips
      }
    }
  }
  const vacation = plan.vacation
  const setYears = vacation.years.filter((y) => y.status === 'set')
  if (vacation.yearStart || setYears.length > 0) {
    const carry = { ...next.vacation.carryOverHcByYear }
    // A carry-over of 0 is stored too: the year is set, so importing again leaves it alone.
    for (const y of setYears) {
      if (y.carryOverHc === null) delete carry[String(y.startYear)]
      else carry[String(y.startYear)] = y.carryOverHc
    }
    next = {
      ...next,
      vacation: {
        ...next.vacation,
        carryOverHcByYear: carry,
        ...(vacation.yearStart ? { yearStart: vacation.yearStart.new } : {})
      }
    }
  }
  return next
}

/** The filled days; a whole day of "other paid absence" keeps SAP's label as its note. */
function notedEntries(days: SapImportPlan['days'], texts: SapImportTexts): DayEntry[] {
  return days.flatMap((d) => {
    if (d.kind === 'absence' && d.sapLabel)
      return [{ ...d.entry, note: texts.sapLabelNote(d.sapLabel) }]
    return d.kind === 'times' || d.kind === 'absence' ? [d.entry] : []
  })
}

export function applySapImport(
  data: AppData,
  plan: SapImportPlan,
  texts: SapImportTexts,
  makeId: (prefix: string) => string = newId
): AppData {
  let next = applyHolidayChanges(
    withEntries(data, notedEntries(plan.days, texts)),
    plan.holidays,
    texts
  )
  const settings = withSettings(next.settings, plan)
  const flexAdds: Adjustment[] = (plan.flextime?.corrections ?? []).map((c) => ({
    id: makeId('adj'),
    date: c.date,
    hc: c.hc,
    note: texts.flexNote(c)
  }))
  const vacationAdds: Adjustment[] = plan.vacation.corrections.map((c) => ({
    id: makeId('adj'),
    date: c.date,
    hc: c.hc,
    note: texts.vacationExtraNote(c.startYear)
  }))
  const adjustments =
    flexAdds.length + vacationAdds.length === 0
      ? next.adjustments
      : {
          flextime: [...next.adjustments.flextime, ...flexAdds],
          vacation: [...next.adjustments.vacation, ...vacationAdds]
        }
  const sapBalances = mergeSapBalances(next.sapBalances, plan.balances)
  next = { ...next, settings, adjustments, sapBalances }
  return next
}
