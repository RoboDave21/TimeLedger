import { monthsOf } from '../sapHistory/collect'
import { monthsBetween, TOL_HC } from './flexSap'
import type { DayCounts, MonthPreview, SapImportPreview, YearPreview } from './previewTypes'
import type { ImportSource } from './source'
import type { FlexCorrectionReason, SapImportPlan } from './types'

/** The preview of a plan: counts per month, year and in total (see previewTypes.ts). */

function emptyCounts(): DayCounts {
  return {
    timesDays: 0,
    absenceDays: {},
    existingDays: 0,
    existingDiffer: 0,
    skipped: { provisional: 0, warning: 0, unknownLabel: 0, noLabel: 0 },
    ruleDiffDays: 0,
    labelDays: { businessTrip: 0, passiveTravel: 0, training: 0 }
  }
}

function addCounts(into: DayCounts, from: DayCounts): void {
  into.timesDays += from.timesDays
  for (const [k, n] of Object.entries(from.absenceDays) as [
    keyof DayCounts['absenceDays'],
    number
  ][])
    into.absenceDays[k] = (into.absenceDays[k] ?? 0) + n
  into.existingDays += from.existingDays
  into.existingDiffer += from.existingDiffer
  for (const k of Object.keys(into.skipped) as (keyof DayCounts['skipped'])[])
    into.skipped[k] += from.skipped[k]
  into.ruleDiffDays += from.ruleDiffDays
  for (const k of Object.keys(into.labelDays) as (keyof DayCounts['labelDays'])[])
    into.labelDays[k] += from.labelDays[k]
}

function monthPreview(
  plan: Omit<SapImportPlan, 'preview'>,
  month: string,
  present: boolean,
  duplicate: boolean
): MonthPreview {
  const m: MonthPreview = {
    ...emptyCounts(),
    month,
    state: 'missing',
    duplicate,
    ruleDiffs: plan.ruleDifferences.filter((r) => r.date.startsWith(month)),
    flex: plan.flextime?.months.find((s) => s.month === month) ?? null,
    vacationYear: plan.vacation.years.find((y) => y.from.startsWith(month)) ?? null
  }
  m.ruleDiffDays = m.ruleDiffs.filter((r) => r.taken).length
  for (const d of plan.days) {
    if (!d.date.startsWith(month)) continue
    if (d.kind === 'times') {
      m.timesDays++
      for (const l of d.labels) m.labelDays[l]++
      // A day with only passive travel is a business-trip day too (as the app shows it).
      if (d.labels.includes('passiveTravel') && !d.labels.includes('businessTrip'))
        m.labelDays.businessTrip++
    } else if (d.kind === 'absence') m.absenceDays[d.type] = (m.absenceDays[d.type] ?? 0) + 1
    else if (d.kind === 'existing') {
      m.existingDays++
      if (d.differs) m.existingDiffer++
    } else if (d.kind === 'skipped') m.skipped[d.reason]++
  }
  const filled = m.timesDays + Object.values(m.absenceDays).reduce((a, b) => a + b, 0)
  if (present) m.state = m.existingDays === 0 ? 'imported' : filled === 0 ? 'existing' : 'mixed'
  return m
}

export function buildPreview(
  plan: Omit<SapImportPlan, 'preview'>,
  source: ImportSource,
  fileCount: number
): SapImportPreview {
  const present = new Set(source.periods.flatMap((p) => monthsOf(p)))
  const duplicateMonths = [...new Set(source.duplicates.flatMap((d) => monthsOf(d)))].sort()
  const sorted = [...present].sort()
  const firstMonth = sorted[0] ?? null
  const lastMonth = sorted[sorted.length - 1] ?? null
  const totals = emptyCounts()
  const years: YearPreview[] = []
  for (const month of firstMonth && lastMonth ? monthsBetween(firstMonth, lastMonth) : []) {
    const m = monthPreview(plan, month, present.has(month), duplicateMonths.includes(month))
    let year = years[years.length - 1]
    if (!year || year.year !== month.slice(0, 4)) {
      year = { ...emptyCounts(), year: month.slice(0, 4), months: [] }
      years.push(year)
    }
    year.months.push(m)
    addCounts(year, m)
    addCounts(totals, m)
  }
  const flex = plan.flextime
  const flexCorrections: Record<FlexCorrectionReason, number> = {
    resetTo40: 0,
    missingMonth: 0,
    recalculation: 0,
    transfer: 0,
    junction: 0
  }
  for (const c of flex?.corrections ?? []) flexCorrections[c.reason]++
  const vacation = plan.vacation
  const extras = vacation.years.filter((y) => y.extraHc > 0)
  return {
    fileCount,
    firstMonth,
    lastMonth,
    years,
    totals,
    daysToWrite: plan.days.filter((d) => d.kind === 'times' || d.kind === 'absence').length,
    missingMonths: plan.missingMonths,
    duplicateMonths,
    flextimeStart: flex
      ? {
          old: { date: flex.old.startDate, balanceHc: flex.old.startBalanceHc },
          new: { date: flex.startDate, balanceHc: flex.startBalanceHc }
        }
      : null,
    flexCorrections,
    payoutAmounts: (flex?.payouts ?? []).map((r) => r.hcPerMonth),
    payoutSkips: flex?.payoutSkips.length ?? 0,
    junctionHc: flex?.corrections.find((c) => c.reason === 'junction')?.hc ?? 0,
    holidays: {
      added: plan.holidays.reduce((n, h) => n + h.add.length, 0),
      removed: plan.holidays.reduce((n, h) => n + h.remove.length, 0),
      removedDates: plan.holidays.flatMap((h) => h.remove),
      yearsWritten: plan.holidays.length
    },
    vacation: {
      yearStartChange: vacation.yearStart,
      entitlementHc: vacation.entitlementHc,
      yearsSet: vacation.years.filter((y) => y.status === 'set').length,
      extraCount: extras.length,
      extraHc: extras.reduce((n, y) => n + y.extraHc, 0),
      protectedWithDifferences: vacation.years.filter(
        (y) => y.status === 'protected' && y.differences.length > 0
      ).length,
      otherEntitlementYears: vacation.years
        .filter((y) => y.grantedHc !== null && y.grantedHc < vacation.entitlementHc - TOL_HC)
        .map((y) => y.startYear),
      lateReprints: source.lateReprints
    }
  }
}
