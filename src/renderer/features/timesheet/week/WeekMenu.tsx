/**
 * The "more" menu of an expanded week segment: clear all project hours of the
 * segment - days and week-level (asks first), book this week.
 */
import { MoreHorizontal } from 'lucide-react'
import type { WeekSegment } from '@shared/calendar'
import { goTo } from '@renderer/app/navStore'
import { batch, clearAllocations, clearWeekAllocations } from '@renderer/data'
import { confirm, DropdownMenu, IconButton } from '@renderer/ui'
import { weekTitle } from '../logic/weekLabel'

export interface WeekMenuProps {
  segment: WeekSegment
}

export function WeekMenu({ segment }: WeekMenuProps) {
  const { monday } = segment
  const clearWeek = async (): Promise<void> => {
    const ok = await confirm({
      title: `Clear all project hours of ${weekTitle(monday)}?`,
      message:
        'The hours assigned to projects in this week - on single days and for the week as a whole - are removed. Clock times and absences stay. You can undo this with Ctrl+Z.',
      confirmLabel: 'Clear allocations',
      tone: 'danger'
    })
    if (!ok) return
    batch('Clear week', () => {
      segment.dates.forEach((d) => clearAllocations(d))
      clearWeekAllocations(segment.range.from)
    })
  }

  return (
    <DropdownMenu
      aria-label={`${weekTitle(monday)} actions`}
      items={[
        { label: 'Clear all allocations of this week', tone: 'danger', onSelect: clearWeek },
        { type: 'separator' },
        { label: 'Book this week', onSelect: () => goTo('booking', { date: segment.range.from }) }
      ]}
      trigger={(t) => <IconButton {...t} icon={MoreHorizontal} size="sm" label="Week actions" />}
    />
  )
}
