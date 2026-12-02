/**
 * The sentences of "Change project" for a row of the "Whole month" card: the
 * row's hours of every week of the month move. The note below the search
 * ("Moves 40 h in Weeks 45 – 48."), the question when moved hours are booked
 * in SAP; the toast is the week's (`swapDoneText`). Pure; the language comes
 * first. The numbers come from `planRowAcross` (@shared/projects).
 */
import type { RowPlanAcross } from '@shared/projects'
import type { Hc, Language } from '@shared/types'
import { formatFor, translate } from '@renderer/i18n'
import { weekListText, type WeekNumberOf } from './monthCardText'
import type { SwapNames } from './rowSwapText'

const hours = (lang: Language, hc: Hc): string =>
  formatFor(lang).hours(hc, { trimZeros: true, unit: true })

const weeksOf = (lang: Language, plan: RowPlanAcross, week: WeekNumberOf): string =>
  weekListText(lang, plan.weeks.map(week))

/** The note below the search: what a pick moves, or how it adds up; notes go along. */
export function monthSwapFooter(
  lang: Language,
  plan: RowPlanAcross,
  names: SwapNames,
  week: WeekNumberOf
): string {
  const parts: string[] = []
  if (plan.movedHc === 0) parts.push(translate(lang, 'timesheet.swap.empty'))
  else if (names.to && plan.targetHc > 0) {
    parts.push(
      translate(lang, 'timesheet.swap.merge', {
        to: names.to,
        moved: hours(lang, plan.movedHc),
        existing: hours(lang, plan.targetHc),
        sum: hours(lang, plan.movedHc + plan.targetHc)
      }),
      translate(lang, 'timesheet.swap.rowGoes', { from: names.from })
    )
  } else {
    parts.push(
      translate(lang, 'rowMenu.monthMoves', {
        hours: hours(lang, plan.movedHc),
        weeks: weeksOf(lang, plan, week)
      })
    )
  }
  if (plan.movedHc > 0 && plan.hasNotes) parts.push(translate(lang, 'timesheet.swap.notes'))
  return parts.join(' ')
}

/** The question before hours booked in SAP move (title and message). */
export function monthBookedQuestion(
  lang: Language,
  plan: RowPlanAcross,
  names: { from: string; to: string },
  week: WeekNumberOf
): { title: string; message: string } {
  return {
    title: translate(lang, 'timesheet.swap.bookedTitle'),
    message: translate(lang, 'rowMenu.monthBookedMessage', {
      booked: hours(lang, plan.bookedHc),
      from: names.from,
      to: names.to,
      weeks: weeksOf(lang, plan, week)
    })
  }
}
