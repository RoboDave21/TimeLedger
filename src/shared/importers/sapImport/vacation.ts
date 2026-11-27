import { addDays } from '../../calendar/dates'
import { entriesInRange } from '../../rules/context'
import { vacationRemainingAt } from '../../rules/vacation'
import { vacationYearOf, vacationYearRange, vacationYearStart } from '../../rules/vacationYear'
import type { AppData, Hc, IsoDate, MonthDay, StatementPeriod } from '../../types'
import { hasAnyData } from './days'
import { TOL_HC } from './flexSap'
import type { VacationPlan, VacationYearPlan } from './types'
import { sameMonthDay, suggestedYearStart } from './vacationStart'

/**
 * The vacation account of the imported years. The vacation year starts as
 * the user set it; when SAP's figures show another start
 * (`suggestedYearStart`), the plan names it and the user may confirm it -
 * only a confirmed start (`chosenStart`) changes the setting, never a
 * silent one. The entitlement is the same every year (the setting's). For each vacation
 * year the stored carry-over is set so that TimeLedger's remaining vacation
 * at the year's first statement equals SAP's "Resturlaub"; when SAP's rest at
 * the end of August is known, the carry-over is that rest and anything SAP
 * credited beyond the entitlement on 1 September becomes one vacation
 * correction ("laut SAP"). A year that already has TimeLedger days or a
 * stored carry-over is never changed - only compared; a year set by the
 * import stores its carry-over even when it is 0, so importing again leaves
 * it alone.
 */

function withVacation(
  data: AppData,
  startYear: number,
  carryHc: Hc | null,
  extra: { date: IsoDate; hc: Hc } | null
): AppData {
  const carry = { ...data.settings.vacation.carryOverHcByYear }
  if (carryHc === null) delete carry[String(startYear)]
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

/**
 * `after`: the data with the imported days and holidays; `chosenStart`: the
 * vacation year start the user confirmed in the preview (none: their setting).
 */
export function planVacation(
  old: AppData,
  after: AppData,
  periods: readonly StatementPeriod[],
  today: IsoDate,
  chosenStart?: MonthDay
): VacationPlan {
  const current = vacationYearStart(old.settings.vacation)
  const start = chosenStart ?? current
  const base: AppData = {
    ...after,
    settings: {
      ...after.settings,
      vacation: { ...after.settings.vacation, yearStart: start }
    }
  }
  const entitlementHc = old.settings.vacation.entitlementHcPerYear
  const suggested = suggestedYearStart(periods, entitlementHc)
  const yearsOf = [...new Set(periods.map((p) => vacationYearOf(p.to, start)))].sort()
  const years: VacationYearPlan[] = []
  const corrections: VacationPlan['corrections'] = []
  for (const startYear of yearsOf) {
    const { from, to } = vacationYearRange(startYear, start)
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
    yearStart: sameMonthDay(start, current) ? null : { old: current, new: start },
    suggestedStart: suggested && !sameMonthDay(suggested, current) ? suggested : null,
    entitlementHc,
    years,
    corrections
  }
}
