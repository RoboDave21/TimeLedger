/**
 * Top row of an expanded week: per day the weekday and date, the hours of the
 * day as the one prominent number (or the holiday / absence name) and a mini
 * split bar by project. A warning only for broken clock times. Hover shows the
 * day's details; click opens the day panel (a working day without times gets
 * a first interval line right away); right-click sets an absence.
 */
import { StickyNote, TriangleAlert } from 'lucide-react'
import { monthName, monthShort, parseIsoDate, WEEKDAY_SHORT } from '@shared/calendar'
import type { DayComputed } from '@shared/rules'
import type { AbsenceType, DayEntry, Hc, IsoDate } from '@shared/types'
import { HoursValue, PROJECT_OTHER_COLOR } from '@renderer/common'
import { setAbsence, setIntervals } from '@renderer/data'
import { cx, SplitBar, Tooltip, type MenuEntry } from '@renderer/ui'
import { ABSENCE_LABELS, dayDetailLines, dayProblems } from '../logic/dayTexts'
import { newInterval } from '../logic/intervals'
import { dayName } from '../logic/weekLabel'
import { openDayPanel } from '../state/timesheetUi'
import { useTimesheetMenu } from '../state/TimesheetMenuProvider'
import { GridRow } from './GridRow'
import grid from './WeekGrid.module.css'
import styles from './DayHeaderRow.module.css'

export interface DayHeaderRowProps {
  visible: DayComputed[]
  visibleEntries: (DayEntry | undefined)[]
  colClasses: string[]
  colors: ReadonlyMap<string, string>
  /** Month (1..12) the week belongs to; other days are shown as "30 Sep". */
  month: number
  today: IsoDate
  weekWorkedHc: Hc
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

export function DayHeaderRow(p: DayHeaderRowProps) {
  const openMenu = useTimesheetMenu()
  const label = (
    <span className={styles.weekHours}>
      <HoursValue hc={p.weekWorkedHc} trimZeros unit dimZero={false} />
    </span>
  )
  return (
    <GridRow label={label} total={<span className={styles.totalHead}>Week</span>}>
      {p.visible.map((d, i) => {
        const entry = p.visibleEntries[i]
        const { month, day } = parseIsoDate(d.date)
        const otherMonth = month !== p.month
        const problems = dayProblems(d)
        const empty = needsTimes(d, entry, p.today)
        const lines = dayDetailLines(d, entry)
        if (otherMonth) lines.unshift(`Counts toward ${monthName(month, 'en')}`)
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
          color: p.colors.get(a.projectId) ?? PROJECT_OTHER_COLOR
        }))
        return (
          <div key={d.date} role="columnheader" className={p.colClasses[i]}>
            <Tooltip
              content={
                <span className={styles.tip}>
                  {lines.map((l) => (
                    <span key={l}>{l}</span>
                  ))}
                </span>
              }
              describe={false}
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
                  {problems.length > 0 && (
                    <TriangleAlert size={13} className={styles.warn} aria-hidden />
                  )}
                  {entry?.note && <StickyNote size={12} className={styles.noteIcon} aria-hidden />}
                  <span className={styles.weekday}>{WEEKDAY_SHORT[d.weekday]}</span>
                  <span className={styles.dayNum}>
                    {day}
                    {otherMonth && ` ${monthShort(month)}`}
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
                <SplitBar
                  size="xs"
                  total={d.workedHc}
                  segments={segments}
                  className={cx(
                    styles.bar,
                    d.workedHc === 0 && d.allocatedHc === 0 && styles.hidden
                  )}
                />
              </button>
            </Tooltip>
          </div>
        )
      })}
    </GridRow>
  )
}
