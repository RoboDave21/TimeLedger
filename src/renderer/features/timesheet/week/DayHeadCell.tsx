/**
 * One day in the header rows of an expanded week (a HeadCell), five lines
 * that sit on the header rows (CSS subgrid) so they share their baselines
 * with the row labels: weekday and date; the day's worked hours as the one
 * prominent number (or the holiday name, or the name of a whole-day absence
 * in its kind's colour on the column's tint - a part-day absence keeps the
 * hours and shows its badge); its overtime; the "On projects" line
 * (HeadBarLine: a small split bar by project and the day's share, rounded
 * like the week's share in Total; nothing without worked hours); badges for
 * what the day is besides plain office work ("Home office", "Vacation", ...).
 * Small icons: a warning for broken clock times, one quiet mark (DayMark:
 * rule, SAP's value or credited by hand), a note. Hover shows the day's
 * details; click opens the day panel (a working day without times gets a
 * first interval line right away); right-click opens the day menu (office /
 * home office, absences). A day of the neighbouring month (split week) works
 * the same; its title adds the month ("30 Sep") and its tooltip starts with
 * where it counts ("Belongs to September - counts there").
 */
import { useState } from 'react'
import { StickyNote, TriangleAlert } from 'lucide-react'
import { parseIsoDate } from '@shared/calendar'
import type { DayComputed } from '@shared/rules'
import { sharePct } from '@shared/stats'
import type { DayEntry, IsoDate, TimeRules } from '@shared/types'
import { HoursValue } from '@renderer/common'
import { setIntervals, useSapDifference } from '@renderer/data'
import { holidayDisplayName, useFormat, useLanguage, useT } from '@renderer/i18n'
import { cx } from '@renderer/ui'
import { ABSENCE_KIND, absenceLabel, dayBadges } from '../logic/dayKinds'
import { dayChoiceOf } from '../logic/dayChoice'
import { wholeDayOffKind } from '../logic/kindTones'
import { dayDetailLines, dayOvertimeHc, dayProblems } from '../logic/dayTexts'
import { newInterval } from '../logic/intervals'
import { dayMark } from '../logic/dayMark'
import { sapMarkLines } from '../logic/sapMark'
import { dayName } from '../logic/weekLabel'
import { openDayPanel } from '../state/timesheetUi'
import { useTimesheetMenu } from '../state/TimesheetMenuProvider'
import { DayKindBadges } from './DayKindBadges'
import { KindFit } from './KindFit'
import kindFit from './KindFit.module.css'
import { DayMark, type DayMarkInfo } from './DayMark'
import { dayMenu } from './dayMenu'
import { barSegments, HeadBarLine } from './HeadBarLine'
import { HeadCell } from './HeadCell'
import { OvertimeValue } from './OvertimeValue'
import cell from './DayHeadCell.module.css'
import styles from './DayHeaderRow.module.css'

export interface DayHeadCellProps {
  day: DayComputed
  entry: DayEntry | undefined
  colClass: string
  colors: ReadonlyMap<string, string>
  today: IsoDate
  rules: TimeRules
  /** The day belongs to the neighbouring month (not part of this week's sums here). */
  otherMonth?: boolean
}

/** A past or current working day without any time data: shows a dash, click adds times. */
function needsTimes(d: DayComputed, entry: DayEntry | undefined, today: IsoDate): boolean {
  return (
    d.targetHc > 0 &&
    d.date <= today &&
    !d.absenceType &&
    d.workOnlyHc === 0 &&
    (entry?.intervals.length ?? 0) === 0
  )
}

/** One bar part per project: its sub-positions add up into it. */
function perProject(entry: DayEntry | undefined) {
  const map = new Map<string, number>()
  for (const a of entry?.allocations ?? []) map.set(a.projectId, (map.get(a.projectId) ?? 0) + a.hc)
  return [...map].map(([projectId, hc]) => ({ projectId, hc }))
}

export function DayHeadCell(props: DayHeadCellProps) {
  const { day: d, entry, colClass, colors, today, rules, otherMonth } = props
  const openMenu = useTimesheetMenu()
  const lang = useLanguage()
  const t = useT()
  const fmt = useFormat()
  // While the mark is hovered, its own tooltip replaces the day tooltip.
  const [onIcon, setOnIcon] = useState(false)
  const { day, month } = parseIsoDate(d.date)
  const problems = dayProblems(lang, d)
  const empty = needsTimes(d, entry, today)
  const belongs = otherMonth
    ? [t('timesheet.dayHead.otherMonth', { month: fmt.monthName(month) })]
    : []
  const sapDiff = useSapDifference(d)
  const lines = [...belongs, ...dayDetailLines(lang, d, entry, rules, sapDiff)]
  // One mark per day: SAP's value counts, so its mark replaces the rule mark.
  const mark: DayMarkInfo | null = sapDiff
    ? { icon: 'sap', lines: sapMarkLines(lang, sapDiff) }
    : dayMark(lang, d, rules, entry?.intervals ?? [])
  const overtime = dayOvertimeHc(d)
  const open = (): void => {
    if (empty) {
      setIntervals(d.date, [newInterval([])])
      openDayPanel(d.date, 'times')
    } else openDayPanel(d.date)
  }
  const name = d.holiday ? holidayDisplayName(d.holiday, lang) : null
  // A whole-day absence is named where the hours would be (no badge twice).
  const choice = dayChoiceOf(entry)
  const wholeDay = choice !== 'worked' && d.workOnlyHc === 0 && !name ? choice : null
  // A whole day off on a working day: its column is tinted, its name in the kind's colour.
  const tinted = wholeDayOffKind(d, entry) !== null
  const badges = dayBadges(entry).filter((k) => !wholeDay || k !== ABSENCE_KIND[wholeDay])
  return (
    <HeadCell
      className={colClass}
      date={d.date}
      tip={lines}
      tipDisabled={onIcon}
      onClick={open}
      onContextMenu={(e) => openMenu(e, dayMenu(lang, d.date, entry))}
      ariaLabel={t('timesheet.dayHead.label', {
        day: dayName(lang, d.date),
        details: lines.join('. ')
      })}
    >
      <span
        className={cx(styles.lineTitle, cell.titleLine, (otherMonth || sapDiff) && cell.titleFit)}
      >
        {problems.length > 0 && <TriangleAlert size={13} className={cell.warn} aria-hidden />}
        {mark && <DayMark mark={mark} onHover={setOnIcon} />}
        {entry?.note && <StickyNote size={12} className={cell.noteIcon} aria-hidden />}
        <span className={cell.weekday}>{fmt.weekdayShort(d.weekday)}</span>
        <span className={cell.dayNum}>{lang === 'de' ? `${day}.` : day}</span>
        {otherMonth && <span className={cx(cell.dayNum, cell.month)}>{fmt.monthShort(month)}</span>}
      </span>
      <span className={cx(styles.lineValue, cell.value, kindFit.box)}>
        {d.workOnlyHc > 0 ? (
          <HoursValue hc={d.workOnlyHc} trimZeros dimZero={false} />
        ) : name ? (
          <span className={cell.name}>{name}</span>
        ) : wholeDay ? (
          <KindFit
            kind={ABSENCE_KIND[wholeDay]}
            text={absenceLabel(lang, wholeDay)}
            iconSize={14}
            className={cx(cell.name, tinted && cell.kindName)}
          />
        ) : empty ? (
          <span className={cell.dash}>–</span>
        ) : null}
      </span>
      <span className={cx(styles.lineOvertime, cell.overtime)}>
        {overtime !== null && <OvertimeValue hc={overtime} />}
      </span>
      <HeadBarLine
        totalHc={d.workOnlyHc}
        segments={barSegments(perProject(entry), colors)}
        share={sharePct(d.allocatedHc, d.workOnlyHc)}
        hidden={d.workOnlyHc === 0 && d.allocatedHc === 0}
      />
      <span className={cx(styles.lineBadges, kindFit.box)}>
        <DayKindBadges kinds={badges} />
      </span>
    </HeadCell>
  )
}
