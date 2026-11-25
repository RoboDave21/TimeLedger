/**
 * The tooltip of the small "SAP" mark of a day head (a day that keeps the
 * value taken from the SAP time statement where it differs from the rules):
 * the rules' value, SAP's value and the reason in one sentence with the
 * difference. It replaces the cup / clock rule mark that day - at most one
 * mark per day, and SAP's value is what counts. The language is the first
 * parameter.
 */
import type { SapDifferenceDay } from '@shared/stats'
import type { Language } from '@shared/types'
import { sapReasonWithDelta } from '@renderer/common/SapDifference/sapDiffText'
import { formatFor, translate } from '@renderer/i18n'

export function sapMarkLines(lang: Language, diff: SapDifferenceDay): string[] {
  const f = formatFor(lang)
  return [
    translate(lang, 'sapDiff.rulesValue', { hours: f.hours(diff.rulesHc) }),
    translate(lang, 'sapDiff.sapValue', { hours: f.hours(diff.sapHc) }),
    sapReasonWithDelta(lang, diff.reason, diff.diffHc)
  ]
}
