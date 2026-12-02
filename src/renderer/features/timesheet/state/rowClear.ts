/**
 * "Clear row" of a week row and of a row of the "Whole month" card: deletes
 * the target's hours of this week segment / this month (days of this month
 * and Whole week) as one undo step; the emptied row stays. When some of
 * these hours are booked in SAP it asks first (danger question like "Remove
 * row", logic/rowClear.ts); booking records are not touched, so booked hours
 * then show "Changed after booking".
 */
import { bookedIndex } from '@shared/booking'
import type { WeekSegment } from '@shared/calendar'
import { planRowAcross } from '@shared/projects'
import { clearRowHours, getData } from '@renderer/data'
import { getLanguage, translate } from '@renderer/i18n'
import { confirm } from '@renderer/ui'
import { clearNeedsAsking, clearQuestion } from '../logic/rowClear'
import type { RemoveScope } from '../logic/rowRemove'
import { addMonthRow } from './monthCardUi'
import { clearProjectRow } from './weekEdits'

/** True when the row may be cleared (nothing booked, or the user said yes). */
async function mayClear(
  segments: readonly WeekSegment[],
  key: string,
  name: string,
  scope: RemoveScope
): Promise<boolean> {
  const lang = getLanguage()
  const data = getData()
  const plan = planRowAcross(data, segments, key, null, bookedIndex(data.bookings))
  if (!clearNeedsAsking(plan)) return true
  return confirm({
    ...clearQuestion(lang, plan, name, scope),
    confirmLabel: translate(lang, 'rowMenu.clearConfirm'),
    tone: 'danger'
  })
}

/** "Clear row" of a week row. */
export async function clearWeekRow(
  segment: WeekSegment,
  key: string,
  name: string,
  scope: RemoveScope
): Promise<void> {
  if (await mayClear([segment], key, name, scope)) clearProjectRow(segment, key)
}

/** "Clear row" of the month card: the month's hours of the target; the row stays. */
export async function clearMonthRow(
  monthKey: string,
  segments: readonly WeekSegment[],
  key: string,
  name: string,
  scope: RemoveScope
): Promise<void> {
  if (!(await mayClear(segments, key, name, scope))) return
  addMonthRow(monthKey, key)
  clearRowHours(segments, key, 'clearRow')
}
