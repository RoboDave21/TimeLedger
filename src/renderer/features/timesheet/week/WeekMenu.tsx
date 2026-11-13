/** The "more" menu of a week card: add last week's projects, clear the week, book it. */
import { MoreHorizontal } from 'lucide-react'
import type { IsoDate } from '@shared/types'
import { goTo } from '@renderer/app/navStore'
import { batch, clearAllocations } from '@renderer/data'
import { confirm, DropdownMenu, IconButton, toast } from '@renderer/ui'
import { weekTitle } from '../logic/weekLabel'
import { addRows } from '../state/timesheetUi'

export interface WeekMenuProps {
  monday: IsoDate
  /** Monday..Sunday. */
  dates: IsoDate[]
  lastWeekIds: string[]
}

export function WeekMenu({ monday, dates, lastWeekIds }: WeekMenuProps) {
  const addLastWeek = (): void => {
    if (lastWeekIds.length === 0) toast.info('Last week has no project hours')
    else addRows(monday, lastWeekIds)
  }

  const clearWeek = async (): Promise<void> => {
    const ok = await confirm({
      title: `Clear all project hours of ${weekTitle(monday)}?`,
      message:
        'The hours assigned to projects on every day of this week are removed. Clock times and absences stay. You can undo this with Ctrl+Z.',
      confirmLabel: 'Clear allocations',
      tone: 'danger'
    })
    if (ok) batch('Clear week', () => dates.forEach((d) => clearAllocations(d)))
  }

  return (
    <DropdownMenu
      aria-label={`${weekTitle(monday)} actions`}
      items={[
        { label: "Add last week's projects", onSelect: addLastWeek },
        { label: 'Clear all allocations of this week', tone: 'danger', onSelect: clearWeek },
        { type: 'separator' },
        { label: 'Book this week', onSelect: () => goTo('booking', { date: monday }) }
      ]}
      trigger={(t) => <IconButton {...t} icon={MoreHorizontal} size="sm" label="Week actions" />}
    />
  )
}
