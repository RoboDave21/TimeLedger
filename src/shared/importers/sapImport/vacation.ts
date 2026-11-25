import { addDays } from '../../calendar/dates'
import { entriesInRange } from '../../rules/context'
import { vacationRemainingAt } from '../../rules/vacation'
import { vacationYearOf, vacationYearRange, vacationYearStart } from '../../rules/vacationYear'
import type { AppData, Hc, IsoDate, MonthDay, StatementPeriod } from '../../types'
import { hasAnyData } from './days'
import { TOL_HC } from './flexSap'
import type { VacationPlan, VacationYearPlan } from './types'

/**
 * The vacation account of the imported years. SAP grants the entitlement on
 * 1 September (the plan proposes that start when the setting says otherwise).
 * The entitlement is the same every year (the setting's). For each vacation
 * year the stored carry-over is set so that TimeLedger's remaining vacation
 * at the year's first statement equals SAP's "Resturlaub"; when SAP's rest at
 * the end of August is known, the carry-over is that rest and anything SAP
 * credited beyond the entitlement on 1 September becomes one vacation
 * correction ("laut SAP"). A year that already has TimeLedger days or a
 * stored carry-over is never changed - only compared.
 */

export const SAP_VACATION_START: MonthDay = { month: 9, day: 1 }

function withVacation(
  data: AppData,
  startYear: number,
  carryHc: Hc | null,
  extra: { date: IsoDate; hc: Hc } | null
): AppData {
  const carry = { ...data.settings.vacation.carryOverHcByYear }
  if (carryHc === null || carryHc === 0) delete carry[String(startYear)]
  else carry[String(startYear)] = carryHc
  const adjustments = extra
    ? {
        ...data.adjustments,
        vacation: [...data.adjustments.vacation, { id: 'plan', note: '', ...extra }]
      }
    : data.adjustments
  return {
    ...data,
    settings: {
      ...data.settings,
      vacation: { ...data.settings.vacation, carryOverHcByYear: carry }
    },
    adjustments
  }
}

function differences(data: AppData, list: readonly StatementPeriod[], today: IsoDate) {
  const out: VacationYearPlan['differences'] = []
  for (const p of list) {
    const appHc = vacationRemainingAt(data, p.to, today)
    const sapHc = p.vacationRemainingHc!
    if (Math.abs(appHc - sapHc) > TOL_HC) out.push({ month: p.to.slice(0, 7), appHc, sapHc })
  }
  return out
}

/** `after`: the data with the imported days and holidays. */
export function planVacation(
  old: AppData,
  after: AppData,
  periods: readonly StatementPeriod[],
  today: IsoDate
): VacationPlan {
  const current = vacationYearStart(old.settings.vacation)
  const changes = current.month !== 9 || current.day !== 1
  const base: AppData = {
    ...after,
    settings: {
      ...after.settings,
      vacation: { ...after.settings.vacation, yearStart: SAP_VACATION_START }
    }
  }
  const entitlementHc = old.settings.vacation.entitlementHcPerYear
  const yearsOf = [...new Set(periods.map((p) => vacationYearOf(p.to, SAP_VACATION_START)))].sort()
  const years: VacationYearPlan[] = []
  const corrections: VacationPlan['corrections'] = []
  for (const startYear of yearsOf) {
    const { from, to } = vacationYearRange(startYear, SAP_VACATION_START)
    const list = periods.filter((p) => p.to >= from && p.to <= to && p.vacationRemainingHc !== null)
    const oldCarry = old.settings.vacation.carryOverHcByYear[String(startYear)]
    const plan: VacationYearPlan = {
      startYear,
      from,
      to,
      status: 'noValue',
      oldCarryOverHc: oldCarry ?? null,
      carryOverHc: null,
      extraHc: 0,
      grantedHc: null,
      differences: []
    }
    years.push(plan)
    if (list.length === 0) continue
    const isProtected = oldCarry !== undefined || entriesInRange(old, from, to).some(hasAnyData)
    if (isProtected) {
      plan.status = 'protected'
      plan.differences = differences(base, list, today)
      continue
    }
    const first = list[0]!
    const zero = withVacation(base, startYear, null, null)
    const total = first.vacationRemainingHc! - vacationRemainingAt(zero, first.to, today)
    const before = periods.find((p) => p.to === addDays(from, -1))
    const restHc = before?.vacationRemainingHc ?? null
    if (restHc !== null) plan.grantedHc = total - restHc + entitlementHc
    const extraHc = restHc !== null && total - restHc > TOL_HC ? total - restHc : 0
    plan.status = 'set'
    plan.extraHc = extraHc
    plan.carryOverHc = total - extraHc
    const extra = extraHc > 0 ? { date: from, hc: extraHc } : null
    if (extra) corrections.push({ ...extra, startYear })
    plan.differences = differences(
      withVacation(base, startYear, plan.carryOverHc, extra),
      list,
      today
    )
  }
  return {
    yearStart: changes ? { old: current, new: SAP_VACATION_START } : null,
    entitlementHc,
    years,
    corrections
  }
}
