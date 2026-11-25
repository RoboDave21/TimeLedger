/**
 * Texts of a day that keeps SAP's value where SAP credited differently from
 * the time rules (reason in figures: `CreditReason` from @shared/rules):
 *   sentence  "SAP did not cut after 19:00"          (+ delta: ": +0.40 h")
 *   short     "not cut after 19:00"                  (list of days)
 *   check     "Reason: SAP did not cut after 19:00 - your rules cut 24 min."
 * and the list as plain text. One wording for the day panel, the week
 * tooltip, the list and the Check screen. The language is the first parameter.
 */
import type { CreditReason } from '@shared/rules'
import type { SapDifferenceSummary } from '@shared/stats'
import type { Hc, Language } from '@shared/types'
import { formatClockRanges } from '@shared/util'
import { formatFor, translate } from '@renderer/i18n'
import { dayText } from '../UncreditedTime/uncreditedText'

type Variant =
  | 'frameEndNone'
  | 'frameEndLess'
  | 'frameEndMore'
  | 'frameStartNone'
  | 'frameStartLess'
  | 'frameStartMore'
  | 'breakMore'
  | 'breakMoreNone'
  | 'breakLess'
  | 'breakLessNone'
  | 'coreTime'
  | 'frameCut'
  | 'unknown'

/** Which wording fits the reason, with its parameters. */
function variantOf(
  lang: Language,
  reason: CreditReason,
  diffHc: Hc
): { variant: Variant; params: Record<string, string> } {
  const f = formatFor(lang)
  switch (reason.kind) {
    case 'frameEnd':
    case 'frameStart': {
      const how =
        reason.sapCutMin === 0 ? 'None' : reason.sapCutMin < reason.rulesCutMin ? 'Less' : 'More'
      return { variant: `${reason.kind}${how}`, params: { time: f.clock(reason.edge) } }
    }
    case 'break': {
      const params = { sap: f.minutes(reason.sapMin), rules: f.minutes(reason.rulesMin) }
      if (reason.sapMin > reason.rulesMin)
        return { variant: reason.rulesMin > 0 ? 'breakMore' : 'breakMoreNone', params }
      return { variant: reason.sapMin > 0 ? 'breakLess' : 'breakLessNone', params }
    }
    case 'coreTime':
      return { variant: 'coreTime', params: { hours: f.hours(reason.hc) } }
    case 'frameCut':
      return {
        variant: 'frameCut',
        params: { sap: f.hours(reason.sapHc), rules: f.hours(reason.rulesHc) }
      }
    case 'unknown':
      return { variant: 'unknown', params: { hours: f.hours(Math.abs(diffHc)) } }
  }
}

/** The reason as a sentence, without the difference. */
export function sapReasonSentence(lang: Language, reason: CreditReason, diffHc: Hc): string {
  const { variant, params } = variantOf(lang, reason, diffHc)
  if (variant === 'unknown')
    return translate(
      lang,
      diffHc < 0 ? 'sapDiff.reason.unknownLess' : 'sapDiff.reason.unknownMore',
      params
    )
  return translate(lang, `sapDiff.reason.${variant}`, params)
}

/**
 * The sentence with the difference where it does not name the hours itself:
 * "SAP did not cut after 19:00: +0.40 h"; core time and unknown stay as they are.
 */
export function sapReasonWithDelta(lang: Language, reason: CreditReason, diffHc: Hc): string {
  const sentence = sapReasonSentence(lang, reason, diffHc)
  if (reason.kind === 'coreTime' || reason.kind === 'unknown') return sentence
  const delta = formatFor(lang).signedHours(diffHc, { unit: true })
  return translate(lang, 'sapDiff.withDelta', { reason: sentence, delta })
}

/** Short words for the list of days: "not cut after 19:00". */
export function sapReasonShort(lang: Language, reason: CreditReason, diffHc: Hc): string {
  const { variant, params } = variantOf(lang, reason, diffHc)
  return translate(lang, `sapDiff.short.${variant}`, params)
}

/** The Check screen's second sentence: "Reason: ... - your rules cut 24 min." */
export function sapReasonCheck(lang: Language, reason: CreditReason, diffHc: Hc): string {
  if (reason.kind === 'unknown') return translate(lang, 'sapDiff.check.unknown')
  const sentence = sapReasonSentence(lang, reason, diffHc)
  if (reason.kind !== 'frameEnd' && reason.kind !== 'frameStart')
    return translate(lang, 'sapDiff.check.reason', { reason: sentence })
  if (reason.rulesCutMin === 0)
    return translate(lang, 'sapDiff.check.reasonCutNothing', { reason: sentence })
  const minutes = formatFor(lang).minutes(reason.rulesCutMin)
  return translate(lang, 'sapDiff.check.reasonCut', { reason: sentence, minutes })
}

/** The list as plain text: a title line, one line per day, the total. */
export function sapDiffPlainText(
  lang: Language,
  summary: SapDifferenceSummary,
  periodLabel: string
): string {
  const f = formatFor(lang)
  const lines = [
    translate(lang, 'sapDiff.text.title', { period: periodLabel }),
    ...summary.days.map((d) =>
      translate(lang, 'sapDiff.text.line', {
        day: dayText(lang, d.date),
        clocked: formatClockRanges(d.clocked),
        what: sapReasonShort(lang, d.reason, d.diffHc),
        rules: f.hours(d.rulesHc),
        sap: f.hours(d.sapHc),
        diff: f.signedHours(d.diffHc)
      })
    ),
    translate(lang, 'sapDiff.text.total', { total: f.signedHours(summary.totalHc) })
  ]
  return lines.join('\n')
}
