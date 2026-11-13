/**
 * The "more" menu of an expanded week segment: clear all project hours of the
 * segment - days and week-level (asks first), book this week.
 */
import { MoreHorizontal } from 'lucide-react'
import type { WeekSegment } from '@shared/calendar'
import { goTo } from '@renderer/app/navStore'
import { batch, clearAllocations, clearWeekAllocations } from '@renderer/data'
import { useLanguage, useT } from '@renderer/i18n'
import { confirm, DropdownMenu, IconButton } from '@renderer/ui'
import { weekTitle } from '../logic/weekLabel'

export interface WeekMenuProps {
  segment: WeekSegment
}

export function WeekMenu({ segment }: WeekMenuProps) {
  const { monday } = segment
  const t = useT()
  const week = weekTitle(useLanguage(), monday)
  const clearWeek = async (): Promise<void> => {
    const ok = await confirm({
      title: t('timesheet.week.clearTitle', { week }),
      message: t('timesheet.week.clearMessage'),
      confirmLabel: t('timesheet.week.clearConfirm'),
      tone: 'danger'
    })
    if (!ok) return
    batch('clearWeek', () => {
      segment.dates.forEach((d) => clearAllocations(d))
      clearWeekAllocations(segment.range.from)
    })
  }

  return (
    <DropdownMenu
      aria-label={t('timesheet.week.actionsLabel', { week })}
      items={[
        { label: t('timesheet.week.clearAll'), tone: 'danger', onSelect: clearWeek },
        { type: 'separator' },
        {
          label: t('timesheet.week.book'),
          onSelect: () => goTo('booking', { date: segment.range.from, periodKind: 'week' })
        }
      ]}
      trigger={(props) => (
        <IconButton
          {...props}
          icon={MoreHorizontal}
          size="sm"
          label={t('timesheet.week.actions')}
        />
      )}
    />
  )
}
