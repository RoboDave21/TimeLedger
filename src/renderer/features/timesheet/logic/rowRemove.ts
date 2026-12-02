/**
 * "Remove row" of a week row or a row of the "Whole month" card (owner's
 * request, round Z): a row without hours here goes at once (toast with Undo);
 * a row with hours asks first ("Attention: 8 h are entered in this row ...")
 * and then deletes them as one undo step. A row is shown while it has hours
 * or is in the list of rows added by hand, so removing takes it out of that
 * list too - otherwise it would stay as an empty row. Pure: what happens,
 * the list helpers and the sentences (the language comes first). The numbers
 * come from `planRowAcross` (@shared/projects).
 */
import { parseIsoDate } from '@shared/calendar'
import type { RowPlanAcross } from '@shared/projects'
import type { Hc, Language } from '@shared/types'
import { formatFor, translate } from '@renderer/i18n'
import { rangeLabel } from './weekLabel'

const hours = (lang: Language, hc: Hc): string =>
  formatFor(lang).hours(hc, { trimZeros: true, unit: true })

/**
 * What "Remove row" does: 'empty' - nothing to delete, the row just goes;
 * 'ask' - hours would be deleted, ask first; null - it cannot be removed (a
 * week row with no hours of this month, shown only for the other month's
 * days of a split week: those count there and keep the row).
 */
export function removeKind(plan: RowPlanAcross): 'empty' | 'ask' | null {
  if (plan.movedHc > 0) return 'ask'
  return plan.staysOn.length > 0 ? null : 'empty'
}

/** The list without `key` and the place it had (-1 when it was not there). */
export function withoutKey(list: readonly string[], key: string): { list: string[]; at: number } {
  const at = list.indexOf(key)
  return { list: at < 0 ? [...list] : list.filter((k) => k !== key), at }
}

/** Undo of `withoutKey`: `key` back at its place (at the end when the list got shorter). */
export function withKeyAt(list: readonly string[], key: string, at: number): string[] {
  if (list.includes(key)) return [...list]
  const next = [...list]
  next.splice(at < 0 ? next.length : Math.min(at, next.length), 0, key)
  return next
}

export interface RemoveScope {
  /** 'week': a week row, 'month': a row of the month card. */
  kind: 'week' | 'month'
  /** "KW 46" or "Oktober". */
  label: string
}

/** The question before hours are deleted (title and message). */
export function removeQuestion(
  lang: Language,
  plan: RowPlanAcross,
  name: string,
  scope: RemoveScope
): { title: string; message: string } {
  const title =
    scope.kind === 'week'
      ? translate(lang, 'rowMenu.removeTitleWeek', { name, week: scope.label })
      : translate(lang, 'rowMenu.removeTitleMonth', { name, month: scope.label })
  const parts = [translate(lang, 'rowMenu.removeMessage', { hours: hours(lang, plan.movedHc) })]
  if (plan.bookedHc > 0) {
    const key = scope.kind === 'week' ? 'rowMenu.removeBookedWeek' : 'rowMenu.removeBookedMonth'
    parts.push(translate(lang, key, { booked: hours(lang, plan.bookedHc) }))
  }
  if (scope.kind === 'week' && plan.staysOn.length > 0) {
    const first = plan.staysOn[0]!
    const last = plan.staysOn[plan.staysOn.length - 1]!
    parts.push(
      translate(lang, 'rowMenu.removeStays', {
        month: formatFor(lang).monthName(parseIsoDate(first).month),
        range: rangeLabel(lang, first, last)
      })
    )
  }
  return { title, message: parts.join(' ') }
}

/** The toast afterwards: "Row Plant Alpha removed" (· "8 h deleted"). */
export function removedText(lang: Language, name: string, deletedHc: Hc): string {
  return deletedHc > 0
    ? translate(lang, 'rowMenu.removedHours', { name, hours: hours(lang, deletedHc) })
    : translate(lang, 'rowMenu.removed', { name })
}
