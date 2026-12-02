/**
 * "Change project" of a week row (owner's decisions 9A-11A, 2026-11-26): the
 * row's hours of this month's days and its Whole week move to the picked
 * target with their notes (`swapRowTarget`); a target that has a row already
 * gets them added. Only when moved hours are booked in SAP it asks once
 * (they must be rebooked there). The row keeps its place and flashes; a
 * toast offers Undo (also Ctrl+Z - one undo step). A row of the "Whole
 * month" card does the same for every week of the month
 * (`changeMonthRowProject`).
 */
import { bookedIndex } from '@shared/booking'
import type { WeekSegment } from '@shared/calendar'
import { planRowAcross, planRowSwap, splitTargetKey, targetName } from '@shared/projects'
import { getData, swapRowTarget, swapRowTargetIn, undo } from '@renderer/data'
import { getLanguage, translate } from '@renderer/i18n'
import { confirm, toast } from '@renderer/ui'
import type { CellPos } from '../logic/gridNav'
import type { WeekNumberOf } from '../logic/monthCardText'
import { monthBookedQuestion } from '../logic/monthRowSwapText'
import { bookedQuestion, swapDoneText } from '../logic/rowSwapText'
import { focusCellSoon } from './gridFocus'
import { monthRowSwapped } from './monthCardUi'
import { rowSwapped } from './timesheetUi'

/** "Plant Alpha · Design" of a target key ('' when unknown). */
export function rowTargetName(key: string): string {
  const byId = new Map(getData().projects.projects.map((p) => [p.id, p]))
  return targetName(byId, splitTargetKey(key)) ?? ''
}

/**
 * The name button of a row (after the change the new row's), focused once it
 * is rendered. `start`: the segment start of a week row, the month key of a
 * row of the "Whole month" card.
 */
export function focusNameSoon(start: string, key: string, attempts = 10): void {
  window.setTimeout(() => {
    const el = document.querySelector<HTMLElement>(
      `[data-row-swap="${CSS.escape(`${start}|${key}`)}"]`
    )
    if (el) el.focus()
    else if (attempts > 1) focusNameSoon(start, key, attempts - 1)
  }, 30)
}

/**
 * Moves the row `from` of the segment to the target `to`. `cell` is the cell
 * F2 was pressed in: the focus goes back to that day of the row afterwards.
 */
export async function changeRowProject(
  segment: WeekSegment,
  from: string,
  to: string,
  cell?: CellPos
): Promise<void> {
  if (from === to) return
  const start = segment.range.from
  const lang = getLanguage()
  const names = { from: rowTargetName(from), to: rowTargetName(to) }
  const plan = planRowSwap(getData(), segment, from, to, bookedIndex(getData().bookings))
  const focusBack = (key: string): void => {
    if (cell) focusCellSoon({ date: cell.date, projectId: key })
    else focusNameSoon(start, key)
  }
  if (plan.bookedHc > 0) {
    const q = bookedQuestion(lang, plan, segment, names)
    const ok = await confirm({
      title: q.title,
      message: q.message,
      confirmLabel: translate(lang, 'timesheet.swap.bookedConfirm')
    })
    if (!ok) return focusBack(from)
  }
  // The UI first: the new row then takes the old one's place in the same render.
  rowSwapped(start, from, to, plan.movedHc === 0)
  if (plan.movedHc > 0 && swapRowTarget(segment, from, to)) {
    toast.success(swapDoneText(lang, plan, names), {
      action: { label: translate(lang, 'timesheet.swap.undo'), onClick: () => void undo() }
    })
  }
  focusBack(to)
}

/**
 * "Change project" of a row of the "Whole month" card: the row's hours of
 * every week of the month move to `to` (one undo step); asks first when moved
 * hours are booked in SAP. The row keeps its place and flashes; toast with Undo.
 */
export async function changeMonthRowProject(
  monthKey: string,
  segments: readonly WeekSegment[],
  from: string,
  to: string,
  weekOf: WeekNumberOf
): Promise<void> {
  if (from === to) return
  const lang = getLanguage()
  const names = { from: rowTargetName(from), to: rowTargetName(to) }
  const plan = planRowAcross(getData(), segments, from, to, bookedIndex(getData().bookings))
  if (plan.bookedHc > 0) {
    const ok = await confirm({
      ...monthBookedQuestion(lang, plan, names, weekOf),
      confirmLabel: translate(lang, 'timesheet.swap.bookedConfirm')
    })
    if (!ok) return focusNameSoon(monthKey, from)
  }
  monthRowSwapped(monthKey, from, to, plan.movedHc === 0)
  if (plan.movedHc > 0 && swapRowTargetIn(segments, from, to)) {
    toast.success(swapDoneText(lang, plan, names), {
      action: { label: translate(lang, 'timesheet.swap.undo'), onClick: () => void undo() }
    })
  }
  focusNameSoon(monthKey, to)
}
