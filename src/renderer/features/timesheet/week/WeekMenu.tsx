/**
 * The "more" menu of an expanded week segment: clear all project hours of
 * the segment - its days and its week-level hours (asks first; the question
 * names the range) -, book this week. In a split week the shown days of the
 * neighbouring month are not touched (they may already be booked there).
 */
import { MoreHorizontal } from 'lucide-react'
import { otherSegmentOf, parseIsoDate, type WeekSegment } from '@shared/calendar'
import { goTo } from '@renderer/app/navStore'
import { useFormat, useLanguage, useT } from '@renderer/i18n'
import { confirm, DropdownMenu, IconButton } from '@renderer/ui'
import { weekTitle } from '../logic/weekLabel'
import { clearWeek } from '../state/weekEdits'

export interface WeekMenuProps {
  segment: WeekSegment
  /** Range of the segment as the header shows it ("1 – 2 Oct"). */
  range: string
}

export function WeekMenu({ segment, range }: WeekMenuProps) {
  const t = useT()
  const fmt = useFormat()
  const week = weekTitle(useLanguage(), segment.monday)
  const askAndClear = async (): Promise<void> => {
    const other = otherSegmentOf(segment)
    const message = other
      ? t('timesheet.week.clearMessageOther', {
          month: fmt.monthName(parseIsoDate(other.range.from).month)
        })
      : t('timesheet.week.clearMessage')
    const ok = await confirm({
      title: t('timesheet.week.clearTitle', { week, range }),
      message,
      confirmLabel: t('timesheet.week.clearConfirm'),
      tone: 'danger'
    })
    if (ok) clearWeek(segment)
  }

  return (
    <DropdownMenu
      aria-label={t('timesheet.week.actionsLabel', { week })}
      items={[
        { label: t('timesheet.week.clearAll'), tone: 'danger', onSelect: askAndClear },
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
