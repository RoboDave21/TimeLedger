/**
 * Typing a month total in the "Whole month" card (owner's decisions 1b, 2a,
 * 3a, 2026-12-02): the difference goes into the weeks' Whole week hours
 * (`planMonthSpread` in @shared/stats), as one undo step. When only booked
 * weeks could take it, it asks first. Afterwards the changed Whole week cells
 * flash and a toast offers Undo (also Ctrl+Z).
 */
import { planMonthSpread, type SpreadWeek } from '@shared/stats'
import type { Hc } from '@shared/types'
import { applyMonthSpread, undo } from '@renderer/data'
import { getLanguage, translate } from '@renderer/i18n'
import { confirm, toast } from '@renderer/ui'
import { bookedSpreadQuestion, spreadDoneText, type WeekNumberOf } from '../logic/monthCardText'
import { flashWeekCells } from './monthCardUi'

export interface MonthSpreadRequest {
  /** The row's target key. */
  key: string
  /** "Plant Alpha · Design" (the toast). */
  name: string
  /** "October" (the question about booked weeks). */
  monthName: string
  weeks: SpreadWeek[]
  currentHc: Hc
  nextHc: Hc
  weekNumberOf: WeekNumberOf
}

export async function spreadMonthTotal(r: MonthSpreadRequest): Promise<void> {
  const lang = getLanguage()
  let plan = planMonthSpread(r.weeks, r.currentHc, r.nextHc)
  if (plan.kind === 'needsBooked') {
    const ok = await confirm(bookedSpreadQuestion(lang, plan.direction, r.monthName))
    if (!ok) return
    plan = planMonthSpread(r.weeks, r.currentHc, r.nextHc, { includeBooked: true })
  }
  // "tooLow" never gets here: the field refuses such a total (MonthTotalInput).
  if (plan.kind !== 'raise' && plan.kind !== 'lower') return
  if (!applyMonthSpread(r.key, plan.changes)) return
  flashWeekCells(
    r.key,
    plan.changes.map((c) => c.start)
  )
  toast.success(spreadDoneText(lang, plan.changes, r.name, r.weekNumberOf), {
    action: { label: translate(lang, 'monthCard.undo'), onClick: () => void undo() }
  })
}
