/**
 * One day in the header rows of an expanded week, five lines that sit on the
 * header rows (CSS subgrid) so they share their baselines with the row
 * labels: weekday and date; the day's worked hours as the one prominent
 * number (or the holiday name, or the name of a whole-day absence in its
 * kind's colour on the column's tint - a part-day absence keeps the hours and
 * shows its badge); its overtime; a mini split bar by project with the
 * day's share on projects to its right ("92 %", rounded like the week's
 * share in Total; nothing without worked hours); badges for what the day is besides plain office work ("Home office",
 * "Vacation", ...). Small icons: a warning for broken clock times, a note,
 * and one quiet rule mark (logic/dayMark.ts): a cup when the break rule
 * deducted time, a clock when time outside the frame was not credited or the
 * core time was not covered; its tooltip has one line per item. A day that
 * keeps SAP's value where it differs from the rules shows the quiet "SAP"
 * mark instead (logic/sapMark.ts: rules, SAP, reason); a day with time
 * credited by hand the quiet pencil mark (logic/dayMark.ts). Hover shows the day's details; click opens the day panel (a working
 * day without times gets a first interval line right away); right-click opens
 * the day menu (office / home office, absences). A day of the neighbouring
 * month (split week) works the same; its title adds the month ("30 Sep") and
 * its tooltip starts with where it counts ("Belongs to September - counts
 * there").
 */
import { useState } from 'react'
import { Clock3, Coffee, StickyNote, TriangleAlert } from 'lucide-react'
import { parseIsoDate } from '@shared/calendar'
import type { DayComputed } from '@shared/rules'
import { sharePct } from '@shared/stats'
import type { DayEntry, IsoDate, TimeRules } from '@shared/types'
import { HoursValue, ManualMark, PROJECT_OTHER_COLOR, SapMark } from '@renderer/common'
import { setIntervals, useSapDifference } from '@renderer/data'
import { holidayDisplayName, useFormat, useLanguage, useT } from '@renderer/i18n'
import { cx, SplitBar, Tooltip } from '@renderer/ui'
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
import { dayMenu } from './dayMenu'
import { OvertimeValue } from './OvertimeValue'
import grid from './WeekGrid.module.css'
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

export function DayHeadCell(props: DayHeadCellProps) {
  const { day: d, entry, colClass, colors, today, rules, otherMonth } = props
  const openMenu = useTimesheetMenu()
  const lang = useLanguage()
  const t = useT()
  const fmt = useFormat()
  // While the rule mark is hovered, its own tooltip replaces the day tooltip.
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
  const ruleMark = dayMark(lang, d, rules, entry?.intervals ?? [])
  const mark = sapDiff ? { icon: 'sap' as const, lines: sapMarkLines(lang, sapDiff) } : ruleMark
  const MarkIcon = mark?.icon === 'break' ? Coffee : Clock3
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
  // One segment per project: its sub-positions add up into it.
  const perProject = new Map<string, number>()
  for (const a of entry?.allocations ?? []) {
    perProject.set(a.projectId, (perProject.get(a.projectId) ?? 0) + a.hc)
  }
  const segments = [...perProject].map(([projectId, hc]) => ({
    key: projectId,
    value: hc,
    color: colors.get(projectId) ?? PROJECT_OTHER_COLOR
  }))
  // The day's share on projects, rounded like the week's (none without worked hours).
  const share = sharePct(d.allocatedHc, d.workOnlyHc)
  return (
    <div role="columnheader" className={cx(colClass, styles.headCell)} data-day={d.date}>
      <Tooltip
        content={
          <span className={cell.tip}>
            {lines.map((l) => (
              <span key={l}>{l}</span>
            ))}
          </span>
        }
        describe={false}
        disabled={onIcon}
        placement="bottom"
      >
        <button
          type="button"
          className={cx(grid.cellButton, styles.head)}
          onClick={open}
          onContextMenu={(e) => openMenu(e, dayMenu(lang, d.date, entry))}
          aria-label={t('timesheet.dayHead.label', {
            day: dayName(lang, d.date),
            details: lines.join('. ')
          })}
        >
          <span
            className={cx(
              styles.lineTitle,
              cell.titleLine,
              (otherMonth || sapDiff) && cell.titleFit
            )}
          >
            {problems.length > 0 && <TriangleAlert size={13} className={cell.warn} aria-hidden />}
            {mark && (
              <Tooltip
                content={
                  <span className={cell.tip}>
                    {mark.lines.map((l) => (
                      <span key={l}>{l}</span>
                    ))}
                  </span>
                }
                describe={false}
              >
                <span
                  className={cell.ruleMark}
                  data-mark={mark.icon}
                  onMouseEnter={() => setOnIcon(true)}
                  onMouseLeave={() => setOnIcon(false)}
                >
                  {mark.icon === 'sap' ? (
                    <SapMark />
                  ) : mark.icon === 'manual' ? (
                    <ManualMark />
                  ) : (
                    <MarkIcon size={12} aria-hidden />
                  )}
                </span>
              </Tooltip>
            )}
            {entry?.note && <StickyNote size={12} className={cell.noteIcon} aria-hidden />}
            <span className={cell.weekday}>{fmt.weekdayShort(d.weekday)}</span>
            <span className={cell.dayNum}>{lang === 'de' ? `${day}.` : day}</span>
            {otherMonth && (
              <span className={cx(cell.dayNum, cell.month)}>{fmt.monthShort(month)}</span>
            )}
          </span>
          <span className={cx(styles.lineValue, cell.value)}>
            {d.workOnlyHc > 0 ? (
              <HoursValue hc={d.workOnlyHc} trimZeros dimZero={false} />
            ) : name ? (
              <span className={cell.name}>{name}</span>
            ) : wholeDay ? (
              <span className={cx(cell.name, tinted && cell.kindName)}>
                {absenceLabel(lang, wholeDay)}
              </span>
            ) : empty ? (
              <span className={cell.dash}>–</span>
            ) : null}
          </span>
          <span className={cx(styles.lineOvertime, cell.overtime)}>
            {overtime !== null && <OvertimeValue hc={overtime} />}
          </span>
          <span
            className={cx(
              styles.lineBar,
              cell.barLine,
              d.workOnlyHc === 0 && d.allocatedHc === 0 && cell.hidden
            )}
          >
            <span className={cell.barBox}>
              <SplitBar size="xs" total={d.workOnlyHc} segments={segments} className={cell.bar} />
            </span>
            {/* Always there (also empty): it keeps the room of "100 %", so all bars end alike. */}
            <span className={cell.share} data-max={fmt.percent(100)}>
              <span>{share !== null ? fmt.percent(share) : ''}</span>
            </span>
          </span>
          <span className={styles.lineBadges}>
            <DayKindBadges kinds={badges} />
          </span>
        </button>
      </Tooltip>
    </div>
  )
}
