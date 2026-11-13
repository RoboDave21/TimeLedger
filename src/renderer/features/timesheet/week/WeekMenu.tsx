/** The "more" menu of an expanded week: clear all allocations (asks first), book this week. */
import { MoreHorizontal } from 'lucide-react'
import type { IsoDate } from '@shared/types'
import { goTo } from '@renderer/app/navStore'
import { batch, clearAllocations } from '@renderer/data'
import { confirm, DropdownMenu, IconButton } from '@renderer/ui'
import { weekTitle } from '../logic/weekLabel'

export interface WeekMenuProps {
  monday: IsoDate
  /** Monday..Sunday. */
  dates: IsoDate[]
}

export function WeekMenu({ monday, dates }: WeekMenuProps) {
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
        { label: 'Clear all allocations of this week', tone: 'danger', onSelect: clearWeek },
        { type: 'separator' },
        { label: 'Book this week', onSelect: () => goTo('booking', { date: monday }) }
      ]}
      trigger={(t) => <IconButton {...t} icon={MoreHorizontal} size="sm" label="Week actions" />}
    />
  )
}
