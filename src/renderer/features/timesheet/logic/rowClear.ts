/**
 * "Clear row" of a week row or a row of the "Whole month" card (round AA,
 * owner's yes): clearing is what the user asked for, so plain hours go
 * without a question - but hours already **booked in SAP** ask first, with
 * the same kind of question as "Remove row" ("Attention: 8 h are entered in
 * this row ... 3 h of them are already booked in SAP ..."). Pure: whether to
 * ask and the sentences (the language comes first). The numbers come from
 * `planRowAcross` (@shared/projects), as for "Remove row".
 */
import { parseIsoDate } from '@shared/calendar'
import type { RowPlanAcross } from '@shared/projects'
import type { Hc, Language } from '@shared/types'
import { formatFor, translate } from '@renderer/i18n'
import type { RemoveScope } from './rowRemove'
import { rangeLabel } from './weekLabel'

const hours = (lang: Language, hc: Hc): string =>
  formatFor(lang).hours(hc, { trimZeros: true, unit: true })

/** Clearing asks first only when some of the hours it deletes are booked in SAP. */
export function clearNeedsAsking(plan: RowPlanAcross): boolean {
  return plan.movedHc > 0 && plan.bookedHc > 0
}

/** The question before booked hours are cleared (title and message). */
export function clearQuestion(
  lang: Language,
  plan: RowPlanAcross,
  name: string,
  scope: RemoveScope
): { title: string; message: string } {
  const title =
    scope.kind === 'week'
      ? translate(lang, 'rowMenu.clearTitleWeek', { name, week: scope.label })
      : translate(lang, 'rowMenu.clearTitleMonth', { name, month: scope.label })
  const parts = [translate(lang, 'rowMenu.clearMessage', { hours: hours(lang, plan.movedHc) })]
  const key = scope.kind === 'week' ? 'rowMenu.removeBookedWeek' : 'rowMenu.removeBookedMonth'
  parts.push(translate(lang, key, { booked: hours(lang, plan.bookedHc) }))
  if (scope.kind === 'week' && plan.staysOn.length > 0) {
    const first = plan.staysOn[0]!
    const last = plan.staysOn[plan.staysOn.length - 1]!
    parts.push(
      translate(lang, 'rowMenu.clearStays', {
        month: formatFor(lang).monthName(parseIsoDate(first).month),
        range: rangeLabel(lang, first, last)
      })
    )
  }
  return { title, message: parts.join(' ') }
}
