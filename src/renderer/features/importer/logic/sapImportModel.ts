/**
 * Figures of the preview of Import > SAP time statements beyond the plan's
 * own counts: the 12-month strip of a year (which form each month takes),
 * the forms used (for the legend), the share of days SAP calculates like the
 * rules, whether the take-over changes anything at all, and the labels of
 * skipped unknown absences. Pure; the sentences are in sapImportText.ts.
 * Doc: docs/features/sap-old-years-import.md.
 */
import {
  mergeSapBalances,
  type DayCounts,
  type MonthPreview,
  type SapImportPlan,
  type SapImportPreview,
  type YearPreview
} from '@shared/importers'
import type { AppData } from '@shared/types'

/** The form of a month in the strip; each has its own text (legend, tooltip). */
export type StripKind = 'filled' | 'existing' | 'mixed' | 'provisional' | 'missing'

/** The order of the legend. */
export const STRIP_KINDS: readonly StripKind[] = [
  'filled',
  'mixed',
  'existing',
  'provisional',
  'missing'
]

export interface StripCell {
  /** "YYYY-MM" */
  month: string
  /** null: before the first or after the last statement (an empty place, keeps the columns aligned). */
  kind: StripKind | null
}

/** A month with planned days counts as "with provisional days", whatever else it has. */
export function stripKindOf(m: MonthPreview): StripKind {
  if (m.state === 'missing') return 'missing'
  if (m.skipped.provisional > 0) return 'provisional'
  if (m.state === 'existing') return 'existing'
  return m.state === 'mixed' ? 'mixed' : 'filled'
}

/** Twelve places, January to December. */
export function stripCells(year: YearPreview): StripCell[] {
  const byMonth = new Map(year.months.map((m) => [m.month, m]))
  return Array.from({ length: 12 }, (_, i) => {
    const month = `${year.year}-${String(i + 1).padStart(2, '0')}`
    const m = byMonth.get(month)
    return { month, kind: m ? stripKindOf(m) : null }
  })
}

/** The forms that occur, in legend order (the legend names only these). */
export function stripKindsUsed(preview: SapImportPreview): StripKind[] {
  const used = new Set(preview.years.flatMap((y) => y.months.map(stripKindOf)))
  return STRIP_KINDS.filter((k) => used.has(k))
}

/**
 * Share of imported days with clock times where SAP credits like the rules,
 * in whole percent, rounded down (never "100 %" while a day differs). null
 * when no day with clock times is imported.
 */
export function agreementPercent(counts: DayCounts): number | null {
  if (counts.timesDays === 0) return null
  return Math.floor(((counts.timesDays - counts.ruleDiffDays) * 100) / counts.timesDays)
}

/** Whole days written (vacation, sick, ...). */
export function absenceDayCount(counts: DayCounts): number {
  return Object.values(counts.absenceDays).reduce((a, b) => a + (b ?? 0), 0)
}

/** Skipped days other than provisional ones (warnings, unknown labels, days without a label). */
export function otherSkippedCount(counts: DayCounts): number {
  const s = counts.skipped
  return s.warning + s.unknownLabel + s.noLabel
}

/**
 * Whether taking over changes anything: days to fill, the flextime chain, the
 * vacation year start or carry-overs, holidays, or SAP's monthly balances.
 * Importing the same files again changes nothing.
 */
export function importChangesSomething(data: AppData, plan: SapImportPlan): boolean {
  const v = plan.vacation
  return (
    plan.preview.daysToWrite > 0 ||
    plan.flextime !== null ||
    v.yearStart !== null ||
    v.corrections.length > 0 ||
    v.years.some((y) => y.status === 'set' && y.carryOverHc !== y.oldCarryOverHc) ||
    plan.holidays.length > 0 ||
    mergeSapBalances(data.sapBalances, plan.balances) !== data.sapBalances
  )
}

/** The labels of skipped unknown absences, each once ("Unbez.Url"). */
export function unknownLabels(plan: SapImportPlan): string[] {
  const labels = plan.days.flatMap((d) =>
    d.kind === 'skipped' && d.reason === 'unknownLabel' && d.label ? [d.label] : []
  )
  return [...new Set(labels)]
}

/** The months of a year without a statement ("YYYY-MM"). */
export function missingMonthsOf(year: YearPreview): string[] {
  return year.months.filter((m) => m.state === 'missing').map((m) => m.month)
}

type Written = Pick<AppData, 'days' | 'sapBalances'>

/**
 * Whether the last take-over is still in effect (for its done state): the
 * document it wrote is the current one or one of the undo steps before it.
 * Undo moves it to the redo side, replacing all data clears the history. The
 * days are compared when days were filled, else SAP's balances (silent
 * changes such as generating holiday years touch neither).
 */
export function sapImportInEffect(
  done: { days: number; written: Written },
  current: Written,
  past: readonly { data: Written }[]
): boolean {
  const key = done.days > 0 ? 'days' : 'sapBalances'
  const doc = done.written[key]
  return current[key] === doc || past.some((step) => step.data[key] === doc)
}
