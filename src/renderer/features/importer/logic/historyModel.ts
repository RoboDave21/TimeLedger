/**
 * Pure helpers of "Check > Flextime and vacation": which corrections are a
 * reset to 40 h, the short note under a correction value, which month the
 * sentence points to and where its button leads, the vacation years that
 * differ. Doc: docs/features/flextime-vacation-history.md.
 */
import type { ChainCause, FlexChain, VacationChainYear } from '@shared/stats'
import type { Adjustment } from '@shared/types'
import { translate } from '@renderer/i18n'
import type { SapState } from '../state/importUi'

const normal = (text: string): string => text.trim().toLocaleLowerCase()

/** The stored note "Reset to 40 h" in every language (written by the import of old years). */
const RESET_NOTES = new Set(
  (['en', 'de'] as const).map((lang) => normal(translate(lang, 'sapImport.notes.resetTo40')))
)

/** A flextime correction "reset to 40 h" (its note decides, in either language). */
export function isResetCorrection(adj: Adjustment): boolean {
  return RESET_NOTES.has(normal(adj.note))
}

/**
 * The short reason under a correction value: its note ("February 2025
 * missing"); a reset's own standard note is left out (the column says it);
 * more corrections in one month add "+1".
 */
export function correctionNote(list: readonly Adjustment[]): string {
  const notes = list.map((a) => a.note.trim()).filter((n) => n && !RESET_NOTES.has(normal(n)))
  if (notes.length === 0) return ''
  return notes.length === 1 ? notes[0]! : `${notes[0]} +${notes.length - 1}`
}

export type FlexSummary =
  | { kind: 'agree'; first: string }
  | { kind: 'one' | 'many'; first: string; cause: ChainCause; count: number }

/** Whether every month agrees, else the first month a difference arose in. */
export function flexSummary(chain: FlexChain): FlexSummary {
  const first = chain.months.find((m) => m.sapEndHc !== null)?.month ?? chain.first
  const [cause] = chain.causes
  if (!cause) return { kind: 'agree', first }
  const count = chain.causes.length
  return { kind: count === 1 ? 'one' : 'many', first, cause, count }
}

/** The vacation years whose rest differs from SAP's, oldest first. */
export function differingYears(years: readonly VacationChainYear[]): VacationChainYear[] {
  return years.filter((y) => y.diffHc !== null && y.diffHc !== 0)
}

/** True when the Check's first tab holds a statement with a period starting in `month`. */
export function statementHasMonth(sap: SapState, month: string): boolean {
  return sap.status === 'ready' && sap.statement.periods.some((p) => p.from.slice(0, 7) === month)
}

/** "2025/26" for a vacation year that starts later than 1 January, else "2025". */
export function vacationYearShort(startYear: number, calendarYear: boolean): string {
  return calendarYear ? String(startYear) : `${startYear}/${String(startYear + 1).slice(2)}`
}
