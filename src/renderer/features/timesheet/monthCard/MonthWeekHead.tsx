/**
 * One week in the header rows of the "Whole month" card - built like a day
 * of a week (the same HeadCell, lines, sizes and bar), so the card reads
 * like a week card: "KW 46" and its days ("9.–13.") where a day has weekday
 * and date (the days only while they fit every week column); the
 * week's worked hours (this month's part) as the prominent number - or, in
 * a week that is all off, the name of its kind, like a day off; its
 * overtime; the "On projects" line (HeadBarLine: day and Whole week hours by
 * project, the week's share); on the badge line the booked state in SAP
 * ("✓ Gebucht", like the collapsed week line) and "2 days vacation". Tooltip: the range,
 * what the column holds and - when booked - that a new month total leaves
 * the week out. A click opens the week further up and scrolls to it.
 */
import type { WeekSegment } from '@shared/calendar'
import { useLanguage, useT } from '@renderer/i18n'
import { cx } from '@renderer/ui'
import { HoursValue } from '@renderer/common'
import { segmentDaysLabel, segmentRangeLabel, weekTitle } from '../logic/weekLabel'
import { weekOvertimeHc, type WeekSummary } from '../logic/weekSummary'
import { expandWeek } from '../state/timesheetUi'
import { BookingMark, bookingWord } from '../week/BookingState'
import { KindBadge } from '../week/DayKindBadges'
import { barSegments, HeadBarLine } from '../week/HeadBarLine'
import { HeadCell } from '../week/HeadCell'
import { OvertimeValue } from '../week/OvertimeValue'
import grid from '../week/WeekGrid.module.css'
import cell from '../week/DayHeadCell.module.css'
import styles from '../week/DayHeaderRow.module.css'
import badges from '../week/DayKindBadges.module.css'
import { KindFit } from '../week/KindFit'
import kindFit from '../week/KindFit.module.css'

export interface MonthWeekHeadProps {
  summary: WeekSummary
  colors: ReadonlyMap<string, string>
  monthKey: string
}

/** Opens a week of the month and scrolls it into view. */
export function openWeekOf(monthKey: string, segment: WeekSegment): void {
  const start = segment.range.from
  expandWeek(monthKey, start)
  window.setTimeout(() => {
    document.querySelector(`[data-week="${start}"]`)?.scrollIntoView({ block: 'nearest' })
  }, 50)
}

export function MonthWeekHead({ summary: s, colors, monthKey }: MonthWeekHeadProps) {
  const t = useT()
  const lang = useLanguage()
  const week = weekTitle(lang, s.segment.monday)
  const lines = [t('monthCard.weekColTip', { week, range: segmentRangeLabel(lang, s.segment) })]
  if (s.booking !== 'none')
    lines.push(t('monthCard.weekBookedTip', { state: bookingWord(t, s.booking, true) }))
  const overtime = weekOvertimeHc(s)
  const vacation =
    s.off || s.vacationDays === 0
      ? null
      : s.vacationDays === 1
        ? t('timesheet.week.vacationDaysOne')
        : t('timesheet.week.vacationDays', { count: s.vacationDays })
  // Named in the tooltip too: a narrow column shows the badge as palm + count.
  if (vacation) lines.push(vacation)
  return (
    <HeadCell
      className={grid.cell}
      tip={lines}
      onClick={() => openWeekOf(monthKey, s.segment)}
      ariaLabel={t('monthCard.weekHead', {
        details: lines.map((l) => l.replace(/\.$/, '')).join('. ')
      })}
    >
      <span className={cx(styles.lineTitle, cell.titleLine, cell.weekFit)}>
        <span className={cell.weekday}>{week}</span>
        <span className={cx(cell.dayNum, cell.weekDays)}>{segmentDaysLabel(lang, s.segment)}</span>
      </span>
      <span className={cx(styles.lineValue, cell.value, kindFit.box)}>
        {s.workedHc > 0 ? (
          <HoursValue hc={s.workedHc} trimZeros dimZero={false} />
        ) : s.off && s.off.main !== 'holiday' ? (
          <KindFit
            kind={s.off.main}
            text={t(`days.${s.off.main}`)}
            iconSize={14}
            className={cell.name}
          />
        ) : s.off ? (
          <span className={cell.name}>{t(`days.${s.off.main}`)}</span>
        ) : null}
      </span>
      <span className={cx(styles.lineOvertime, cell.overtime)}>
        {overtime !== null && <OvertimeValue hc={overtime} />}
      </span>
      <HeadBarLine
        totalHc={s.workedHc}
        segments={barSegments(
          s.byProject.map((p) => ({ projectId: p.projectId, hc: p.totalHc })),
          colors
        )}
        share={s.sharePct}
        hidden={s.workedHc === 0 && s.assignedHc === 0}
      />
      <span className={cx(styles.lineBadges, kindFit.box)}>
        {(vacation || s.booking !== 'none') && (
          <span className={badges.list}>
            <BookingMark status={s.booking} className={cell.stateMark} />
            {vacation && (
              <KindBadge kind="vacation" compact={String(s.vacationDays)}>
                {vacation}
              </KindBadge>
            )}
          </span>
        )}
      </span>
    </HeadCell>
  )
}
