/**
 * "Remove row" of a week row and of a row of the "Whole month" card (round
 * Z): a row with nothing to delete goes at once; a row with hours asks first
 * (danger question naming the hours, the booked ones and - in a split week -
 * the other month's days that stay) and then deletes this week's / this
 * month's hours of the target as one undo step (`clearRowHours`). Either way
 * the row leaves the rows added by hand, so it does not stay as an empty row,
 * and a toast offers Undo: the hours come back (one undo step, also Ctrl+Z)
 * and the row is shown again at its place. Booking records are not touched,
 * as with "Clear row": booked hours then show "Changed after booking".
 */
import { bookedIndex } from '@shared/booking'
import type { WeekSegment } from '@shared/calendar'
import { planRowAcross } from '@shared/projects'
import type { IsoDate } from '@shared/types'
import { clearRowHours, getData, undo } from '@renderer/data'
import { getLanguage, translate } from '@renderer/i18n'
import { confirm, toast } from '@renderer/ui'
import { removedText, removeKind, removeQuestion, type RemoveScope } from '../logic/rowRemove'
import type { RowPlace } from '../logic/weekRows'
import { weekRowsOf } from './gridFocus'
import { hideMonthRow, showMonthRowAgain } from './monthCardUi'
import { focusNameSoon } from './rowSwap'
import { hideRow, showRowAgain } from './timesheetUi'

interface RemoveRequest {
  segments: readonly WeekSegment[]
  key: string
  /** "Plant Alpha · Design" (question, toast). */
  name: string
  scope: RemoveScope
  /** Takes the row out of the rows added by hand; returns what puts it back. */
  hide: () => () => void
  /** Where the focus goes afterwards (the next row's name). */
  focusAfter: () => void
}

async function removeRow(r: RemoveRequest): Promise<void> {
  const lang = getLanguage()
  const data = getData()
  const plan = planRowAcross(data, r.segments, r.key, null, bookedIndex(data.bookings))
  const kind = removeKind(plan)
  if (!kind) return
  if (kind === 'ask') {
    const ok = await confirm({
      ...removeQuestion(lang, plan, r.name, r.scope),
      confirmLabel: translate(lang, 'rowMenu.removeConfirm'),
      tone: 'danger'
    })
    if (!ok) return
  }
  const putBack = r.hide()
  const deleted = kind === 'ask' && clearRowHours(r.segments, r.key, 'removeRow')
  r.focusAfter()
  toast.success(removedText(lang, r.name, deleted ? plan.movedHc : 0), {
    action: {
      label: translate(lang, 'rowMenu.undo'),
      onClick: () => {
        if (deleted) undo()
        putBack()
      }
    }
  })
}

/** Where a row comes back with Undo: below the row above it, else above the row below it. */
function placeOf(rows: readonly string[], key: string): RowPlace | undefined {
  const i = rows.indexOf(key)
  if (i > 0) return { id: key, after: rows[i - 1] }
  if (i === 0 && rows.length > 1) return { id: key, before: rows[1] }
  return undefined
}

/** The row's neighbour that gets the focus (the next one, else the one above). */
function neighbour(rows: readonly string[], key: string): string | undefined {
  const i = rows.indexOf(key)
  return rows[i + 1] ?? (i > 0 ? rows[i - 1] : undefined)
}

/** "Remove row" of a week row (`rows`: the week's rows in their order). */
export function removeWeekRow(
  segment: WeekSegment,
  key: string,
  name: string,
  scope: RemoveScope,
  rows: readonly string[]
): Promise<void> {
  const start = segment.range.from
  const next = neighbour(rows, key)
  return removeRow({
    segments: [segment],
    key,
    name,
    scope,
    hide: () => {
      const at = hideRow(start, key, placeOf(rows, key))
      return () => showRowAgain(start, key, at)
    },
    focusAfter: () => next && focusNameSoon(start, next)
  })
}

/**
 * "Remove row" of the month card: the month's hours of the target go, and the
 * row leaves the card's and the weeks' rows added by hand (an expanded week
 * does not keep an empty row of it either).
 */
export function removeMonthRow(
  monthKey: string,
  segments: readonly WeekSegment[],
  key: string,
  name: string,
  scope: RemoveScope,
  rows: readonly string[]
): Promise<void> {
  const next = neighbour(rows, key)
  return removeRow({
    segments,
    key,
    name,
    scope,
    hide: () => {
      const at = hideMonthRow(monthKey, key, placeOf(rows, key))
      // Expanded weeks get it back at its place there, too.
      const weeks: [IsoDate, number][] = segments.map((s) => {
        const start = s.range.from
        return [start, hideRow(start, key, placeOf(weekRowsOf(start), key))]
      })
      return () => {
        showMonthRowAgain(monthKey, key, at)
        for (const [start, i] of weeks) showRowAgain(start, key, i)
      }
    },
    focusAfter: () => next && focusNameSoon(monthKey, next)
  })
}
