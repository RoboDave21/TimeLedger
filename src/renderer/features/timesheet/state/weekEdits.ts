/**
 * Edits that change a whole week at once: a typed week total for a project,
 * clearing a row, and "Like last week". Each is one undo step (batch) and
 * tells the user with a toast when not everything fitted.
 */
import { isoWeekOf } from '@shared/calendar'
import type { DayComputed } from '@shared/rules'
import { planLikeLastWeek } from '@shared/stats'
import type { DayEntry, Hc, IsoDate } from '@shared/types'
import { formatHc } from '@shared/util'
import { batch, clearAllocations, setAllocation } from '@renderer/data'
import { confirm, toast } from '@renderer/ui'
import { planWeekTotal } from '../logic/weekTotal'
import { projectHcOn } from '../logic/weekSummary'
import { addRows } from './timesheetUi'

const hours = (hc: Hc) => formatHc(hc, { trimZeros: true })

/** Sets a project's hours on the given days to `totalHc`, spread by the week-total rule; 0 clears the row. */
export function applyWeekTotal(
  monday: IsoDate,
  projectId: string,
  days: readonly DayComputed[],
  entries: readonly (DayEntry | undefined)[],
  totalHc: Hc
): void {
  // The row stays visible even when it ends up without hours.
  addRows(monday, [projectId])
  const week = isoWeekOf(monday).week
  if (totalHc === 0) {
    batch('Clear row', () => days.forEach((d) => setAllocation(d.date, projectId, 0)))
    return
  }
  const plan = planWeekTotal(
    days.map((d, i) => ({
      date: d.date,
      workedHc: d.workedHc,
      othersHc: d.allocatedHc - projectHcOn(entries[i], projectId)
    })),
    totalHc
  )
  if (plan.freeHc === 0) {
    toast.info(`No free hours in week ${week} - the other projects already use all worked hours`)
    return
  }
  batch('Distribute week total', () => {
    for (const v of plan.values) setAllocation(v.date, projectId, v.hc)
  })
  if (plan.shortHc > 0) toast.info(`Only ${hours(plan.freeHc)} h were free in week ${week}`)
}

export interface LikeLastWeekArgs {
  monday: IsoDate
  /** The 7 days of this week. */
  days: readonly DayComputed[]
  /** Hours per (active) project in the previous week. */
  previousByProject: ReadonlyMap<string, Hc>
  previousWorkedHc: Hc
}

/** Applies last week's project shares to this week; asks first when the week has hours on projects. */
export async function applyLikeLastWeek(args: LikeLastWeekArgs): Promise<void> {
  const { monday, days } = args
  const week = isoWeekOf(monday).week
  const assigned = days.reduce((a, d) => a + d.allocatedHc, 0)
  if (assigned > 0) {
    const ok = await confirm({
      title: `Replace the project hours of week ${week}?`,
      message: `The ${hours(assigned)} h already on projects this week are replaced by last week's split. You can undo this with Ctrl+Z.`,
      confirmLabel: 'Replace'
    })
    if (!ok) return
  }
  const plan = planLikeLastWeek({
    previousByProject: args.previousByProject,
    previousWorkedHc: args.previousWorkedHc,
    workedByDay: days.map((d) => d.workedHc)
  })
  batch('Like last week', () => {
    for (const d of days) clearAllocations(d.date)
    for (const [projectId, values] of plan.byProject) {
      values.forEach((hc, i) => {
        if (hc > 0) setAllocation(days[i].date, projectId, hc)
      })
    }
  })
}
