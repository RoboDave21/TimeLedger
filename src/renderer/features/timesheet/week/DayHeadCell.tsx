/**
 * One day in the top row of an expanded week: weekday and date, the hours of
 * the day as the one prominent number (or the holiday / absence name), the
 * day's overtime in small quiet text under it and a mini split bar by
 * project. Small icons: a warning for broken clock times, a note, and a
 * quiet cup when the break rule deducted time (its tooltip says how much).
 * Hover shows the day's details; click opens the day panel (a working day
 * without times gets a first interval line right away); right-click sets an
 * absence.
 */
import { useState } from 'react'
import { StickyNote, Coffee, TriangleAlert } from 'lucide-react'
import { monthName, monthShort, parseIsoDate, WEEKDAY_SHORT } from '@shared/calendar'
import type { DayComputed } from '@shared/rules'
import type { AbsenceType, DayEntry, IsoDate, TimeRules } from '@shared/types'
import { HoursValue, PROJECT_OTHER_COLOR } from '@renderer/common'
import { setAbsence, setIntervals } from '@renderer/data'
import { cx, SplitBar, Tooltip, type MenuEntry } from '@renderer/ui'
import { ABSENCE_LABELS, dayDetailLines, dayOvertimeHc, dayProblems } from '../logic/dayTexts'
import { newInterval } from '../logic/intervals'
import { breakNote } from '../logic/ruleNotes'
import { dayName } from '../logic/weekLabel'
import { openDayPanel } from '../state/timesheetUi'
import { useTimesheetMenu } from '../state/TimesheetMenuProvider'
import { OvertimeValue } from './OvertimeValue'
import grid from './WeekGrid.module.css'
import styles from './DayHeaderRow.module.css'

export interface DayHeadCellProps {
  day: DayComputed
  entry: DayEntry | undefined
  colClass: string
  colors: ReadonlyMap<string, string>
  /** Month (1..12) the week belongs to; other days are shown as "30 Sep". */
  month: number
  today: IsoDate
  rules: TimeRules
}

const MENU_ABSENCES: [AbsenceType, string][] = [
  ['vacation', 'Vacation'],
  ['sick', 'Sick leave'],
  ['flextime', 'Flextime day'],
  ['otherPaid', 'Other paid leave']
]

function absenceMenu(date: IsoDate, current: AbsenceType | undefined): MenuEntry[] {
  return [
    ...MENU_ABSENCES.map(([type, label]) => ({
      label: current === type ? `${label} ✓` : label,
      onSelect: () => setAbsence(date, { type })
    })),
    { label: 'Clear absence', disabled: !current, onSelect: () => setAbsence(date, undefined) },
    { type: 'separator' as const },
    { label: 'Open details', onSelect: () => openDayPanel(date) }
  ]
}

/** A past or current working day without any time data: shows a dash, click adds times. */
function needsTimes(d: DayComputed, entry: DayEntry | undefined, today: IsoDate): boolean {
  return (
    d.targetHc > 0 &&
    d.date <= today &&
    !d.absenceType &&
    d.workedHc === 0 &&
    (entry?.intervals.length ?? 0) === 0
  )
}

export function DayHeadCell({
  day: d,
  entry,
  colClass,
  colors,
  month,
  today,
  rules
}: DayHeadCellProps) {
  const openMenu = useTimesheetMenu()
  // While the break icon is hovered, its own tooltip replaces the day tooltip.
  const [onIcon, setOnIcon] = useState(false)
  const { month: dayMonth, day } = parseIsoDate(d.date)
  const otherMonth = dayMonth !== month
  const problems = dayProblems(d)
  const empty = needsTimes(d, entry, today)
  const lines = dayDetailLines(d, entry, rules)
  if (otherMonth) lines.unshift(`Counts toward ${monthName(dayMonth, 'en')}`)
  const brk = breakNote(d, rules, entry?.intervals ?? [])
  const breakDeducted = d.breakDeductMin > 0 && brk !== null
  const overtime = dayOvertimeHc(d)
  const open = (): void => {
    if (empty) {
      setIntervals(d.date, [newInterval([])])
      openDayPanel(d.date, 'times')
    } else openDayPanel(d.date)
  }
  const name = d.holiday?.name ?? (d.absenceType ? ABSENCE_LABELS[d.absenceType] : null)
  const segments = (entry?.allocations ?? []).map((a) => ({
    key: a.projectId,
    value: a.hc,
    color: colors.get(a.projectId) ?? PROJECT_OTHER_COLOR
  }))
  return (
    <div role="columnheader" className={colClass}>
      <Tooltip
        content={
          <span className={styles.tip}>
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
          className={cx(grid.cellButton, styles.head, otherMonth && styles.otherMonth)}
          onClick={open}
          onContextMenu={(e) => openMenu(e, absenceMenu(d.date, d.absenceType))}
          aria-label={`${dayName(d.date)}. ${lines.join('. ')}. Open day details`}
        >
          <span className={styles.titleLine}>
            {problems.length > 0 && <TriangleAlert size={13} className={styles.warn} aria-hidden />}
            {breakDeducted && (
              <Tooltip content={brk.text} describe={false}>
                <span
                  className={styles.breakIcon}
                  onMouseEnter={() => setOnIcon(true)}
                  onMouseLeave={() => setOnIcon(false)}
                >
                  <Coffee size={12} aria-hidden />
                </span>
              </Tooltip>
            )}
            {entry?.note && <StickyNote size={12} className={styles.noteIcon} aria-hidden />}
            <span className={styles.weekday}>{WEEKDAY_SHORT[d.weekday]}</span>
            <span className={styles.dayNum}>
              {day}
              {otherMonth && ` ${monthShort(dayMonth)}`}
            </span>
          </span>
          <span className={styles.value}>
            {d.workedHc > 0 ? (
              <HoursValue hc={d.workedHc} trimZeros dimZero={false} />
            ) : name ? (
              <span className={styles.name}>{name}</span>
            ) : empty ? (
              <span className={styles.dash}>–</span>
            ) : null}
          </span>
          <span className={styles.overtime}>
            {overtime !== null && <OvertimeValue hc={overtime} />}
          </span>
          <SplitBar
            size="xs"
            total={d.workedHc}
            segments={segments}
            className={cx(styles.bar, d.workedHc === 0 && d.allocatedHc === 0 && styles.hidden)}
          />
        </button>
      </Tooltip>
    </div>
  )
}
