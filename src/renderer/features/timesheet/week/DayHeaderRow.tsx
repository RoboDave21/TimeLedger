/**
 * Top row of a week card: "Mon 9" per day with badges for holiday, absence,
 * note and problems. Click opens the day panel; right-click sets an absence.
 */
import { StickyNote, TriangleAlert } from 'lucide-react'
import { parseIsoDate, WEEKDAY_SHORT } from '@shared/calendar'
import type { DayComputed } from '@shared/rules'
import type { AbsenceType, DayEntry, IsoDate } from '@shared/types'
import { setAbsence } from '@renderer/data'
import { Badge, cx, Tooltip, type MenuEntry } from '@renderer/ui'
import { ABSENCE_LABELS, ABSENCE_TONES, dayProblems } from '../logic/dayTexts'
import { openDayPanel } from '../state/timesheetUi'
import { useTimesheetMenu } from '../state/TimesheetMenuProvider'
import { GridRow } from './GridRow'
import grid from './WeekGrid.module.css'
import styles from './DayHeaderRow.module.css'

export interface DayHeaderRowProps {
  visible: DayComputed[]
  visibleEntries: (DayEntry | undefined)[]
  colClasses: string[]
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

export function DayHeaderRow({ visible, visibleEntries, colClasses }: DayHeaderRowProps) {
  const openMenu = useTimesheetMenu()
  return (
    <GridRow label={null} total={<span className={styles.totalHead}>Total</span>}>
      {visible.map((d, i) => {
        const note = visibleEntries[i]?.note
        const problems = dayProblems(d)
        return (
          <div key={d.date} role="columnheader" className={colClasses[i]}>
            <button
              type="button"
              className={cx(grid.cellButton, styles.head)}
              onClick={() => openDayPanel(d.date)}
              onContextMenu={(e) => openMenu(e, absenceMenu(d.date, d.absenceType))}
            >
              <span className={styles.titleLine}>
                {problems.length > 0 && (
                  <Tooltip content={problems.join('. ')}>
                    <TriangleAlert
                      size={13}
                      className={styles.warn}
                      aria-label={problems.join('. ')}
                    />
                  </Tooltip>
                )}
                {note && (
                  <Tooltip content={note}>
                    <StickyNote
                      size={13}
                      className={styles.noteIcon}
                      aria-label={`Note: ${note}`}
                    />
                  </Tooltip>
                )}
                <span className={styles.weekday}>{WEEKDAY_SHORT[d.weekday]}</span>
                <span className={styles.dayNum}>{parseIsoDate(d.date).day}</span>
              </span>
              {d.holiday && (
                <Badge tone="neutral" className={styles.badge} title={d.holiday.name}>
                  {d.holiday.name}
                </Badge>
              )}
              {d.absenceType && (
                <Badge tone={ABSENCE_TONES[d.absenceType]} className={styles.badge}>
                  {ABSENCE_LABELS[d.absenceType]}
                </Badge>
              )}
            </button>
          </div>
        )
      })}
    </GridRow>
  )
}
