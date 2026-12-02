/**
 * Texts of time credited by hand that pure logic builds: what one day's
 * credit is in short words ("30 min before 06:45, 10 min break"). The
 * language is the first parameter.
 */
import { MANUAL_CREDIT_RULES, type RuleMinutes } from '@shared/rules'
import type { Language, TimeRules } from '@shared/types'
import { formatFor, translate } from '@renderer/i18n'

export function creditWhatText(lang: Language, byRule: RuleMinutes, rules: TimeRules): string {
  const f = formatFor(lang)
  const time = { frameStart: rules.frameStart, frameEnd: rules.frameEnd, break: null }
  return MANUAL_CREDIT_RULES.filter((r) => byRule[r] > 0)
    .map((r) => {
      const at = time[r]
      return translate(lang, `manualCredit.rule.${r}`, {
        minutes: f.minutes(byRule[r]),
        time: at === null ? '' : f.clock(at)
      })
    })
    .join(', ')
}
