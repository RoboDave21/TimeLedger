/**
 * Small decisions of the SAP bookings preview with many files (old years,
 * one file per calendar week): when the compact list is shown, the state of
 * a period's row, new / known projects of a period, and the sums behind the
 * choices for all files. Doc: docs/features/sap-bookings-import.md
 * ("Many files").
 */
import type { SapBookingsPlan, SapFilePlan, SapUnknownProject } from '@shared/importers'
import type { Hc } from '@shared/types'

/** Up to this many periods the preview shows one full block per period; more: the compact list. */
export const FULL_BLOCKS_MAX = 3

export function showCompactList(plan: SapBookingsPlan): boolean {
  return plan.files.length > FULL_BLOCKS_MAX
}

/**
 * What a period's row says, most important first. Without worked hours in
 * the period everything is "over" - the row says why instead (no working
 * times yet: spread by the target hours).
 */
export type SapPeriodState =
  'noPeriod' | 'overlaps' | 'skipped' | 'nothing' | 'noWorked' | 'over' | 'ok'

export function periodState(file: SapFilePlan): SapPeriodState {
  if (file.idle) return 'nothing'
  if (!file.period) return 'noPeriod'
  if (file.overlapsWith) return 'overlaps'
  // Imported before and "Keep": left as it is (a quiet state, not a problem).
  if (file.skipped) return 'skipped'
  if (file.importedHc === 0) return 'nothing'
  if (file.basis !== 'worked') return 'noWorked'
  if (file.overHc.some((hc) => hc > 0)) return 'over'
  return 'ok'
}

/** Projects of a period's rows: new ones (created on take-over) and known ones, each counted once. */
export function projectCounts(file: SapFilePlan): { fresh: number; known: number } {
  const fresh = new Set<string>()
  const known = new Set<string>()
  for (const row of file.rows) {
    if (row.target.projectId) known.add(row.target.projectId)
    else fresh.add(row.target.projectKey)
  }
  return { fresh: fresh.size, known: known.size }
}

/** The receivers TimeLedger does not know, over all periods (each once, hours added up). */
export function allUnknown(plan: SapBookingsPlan): SapUnknownProject[] {
  const byKey = new Map<string, SapUnknownProject>()
  for (const file of plan.files)
    for (const u of file.unknown) {
      const before = byKey.get(u.key)
      byKey.set(u.key, before ? { ...before, hc: before.hc + u.hc } : u)
    }
  return [...byKey.values()]
}

/** 'create' / 'skip' when all unknown receivers have the same choice, else 'mixed'. */
export function unknownChoiceOfAll(
  unknown: readonly SapUnknownProject[]
): 'create' | 'skip' | 'mixed' {
  if (unknown.every((u) => u.choice.create)) return 'create'
  if (unknown.every((u) => !u.choice.create)) return 'skip'
  return 'mixed'
}

/** Periods with hours on projects already, and those hours. */
export function existingSummary(plan: SapBookingsPlan): { periods: number; hc: Hc } {
  const withHours = plan.files.filter((f) => f.existingHc > 0)
  return { periods: withHours.length, hc: withHours.reduce((s, f) => s + f.existingHc, 0) }
}

/**
 * Periods whose week parts have more on projects than worked, with the hours
 * over - only periods with worked hours (the others are named as "no working
 * times yet").
 */
export function overPeriods(plan: SapBookingsPlan): { file: SapFilePlan; hc: Hc }[] {
  return plan.files.flatMap((file) => {
    if (file.basis !== 'worked') return []
    const hc = file.overHc.reduce((s, v) => s + v, 0)
    return hc > 0 ? [{ file, hc }] : []
  })
}

/** Periods spread by target hours or days because nothing was worked there yet. */
export function noWorkedCount(plan: SapBookingsPlan): number {
  return plan.files.filter((f) => f.period && f.basis !== 'worked').length
}

/** Sort key of a period's row: its first day; rows without a period last, in file order. */
export function periodOrder(files: readonly SapFilePlan[]): SapFilePlan[] {
  return [...files].sort((a, b) => {
    if (!a.range || !b.range) return a.range ? -1 : b.range ? 1 : 0
    return a.range.from < b.range.from ? -1 : a.range.from > b.range.from ? 1 : 0
  })
}
