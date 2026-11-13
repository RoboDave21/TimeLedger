/**
 * One week of the timesheet: header with the week's figures, then the grid
 * (day header, times, worked, to assign, project rows, add row). Memoised and
 * fed by a narrow store subscription (useWeekModel), so typing in one week
 * does not re-render the others.
 */
import { memo, useLayoutEffect, useMemo, type CSSProperties } from 'react'
import { addDays } from '@shared/calendar'
import type { Hc, IsoDate } from '@shared/types'
import { useBookedIndex, useProjectsById } from '@renderer/data'
import { cx } from '@renderer/ui'
import type { GridWeek } from '../logic/gridNav'
import { weekTitle } from '../logic/weekLabel'
import { weekBookingStatus } from '../logic/weekSummary'
import { registerWeekLayout, unregisterWeekLayout } from '../state/gridFocus'
import { useTimesheetUi } from '../state/timesheetUi'
import { AddProjectRow } from './AddProjectRow'
import { columnClasses } from './columnClasses'
import { DayHeaderRow } from './DayHeaderRow'
import { ProjectRow } from './ProjectRow'
import { TimeRow } from './TimeRow'
import { ToAssignRow } from './ToAssignRow'
import { useWeekModel } from './useWeekModel'
import { WeekHeader } from './WeekHeader'
import { WorkedRow } from './WorkedRow'
import grid from './WeekGrid.module.css'
import styles from './WeekCard.module.css'

export interface WeekCardProps {
  monday: IsoDate
  /** Flextime balance at the end of the week. */
  flexEndHc?: Hc
}

/** Rough height of a card before it was first rendered (content-visibility placeholder). */
function estimateHeight(rows: number): number {
  return 48 + 150 + (rows + 1) * 32
}

function WeekCardImpl({ monday, flexEndHc }: WeekCardProps) {
  const m = useWeekModel(monday)
  const booked = useBookedIndex()
  const projectsById = useProjectsById()
  const sunday = addDays(monday, 6)
  const inWeek = (d: IsoDate | null | undefined): IsoDate | null =>
    d && d >= monday && d <= sunday ? d : null
  const selected = useTimesheetUi((s) => inWeek(s.panelDate))
  const flash = useTimesheetUi((s) => inWeek(s.flash?.date))

  const { visible, rows } = m
  const colClasses = useMemo(
    () => columnClasses(visible, m.today, selected, flash),
    [visible, m.today, selected, flash]
  )
  const template = useMemo(
    () =>
      [
        'var(--ts-label-w)',
        ...visible.map((d) =>
          d.isWeekend && m.extraWeekend ? 'var(--ts-extra-w)' : 'var(--ts-day-w)'
        ),
        'minmax(var(--ts-total-w), 1fr)'
      ].join(' '),
    [visible, m.extraWeekend]
  )
  const booking = useMemo(
    () => weekBookingStatus(m.weekDates, m.entries, booked),
    [m.weekDates, m.entries, booked]
  )
  const pickerRecent = useMemo(
    () => [...new Set([...m.shownIds, ...m.recentIds])],
    [m.shownIds, m.recentIds]
  )

  // Tell the keyboard navigation which cells this week has.
  useLayoutEffect(() => {
    const layout: GridWeek = {
      monday,
      rows: rows.map((r) => r.projectId),
      days: visible.map((d) => d.date)
    }
    registerWeekLayout(layout)
    return () => unregisterWeekLayout(monday, layout)
  }, [monday, rows, visible])

  const style = {
    '--ts-cols': template,
    containIntrinsicSize: `auto ${estimateHeight(rows.length)}px`
  } as CSSProperties

  return (
    <section
      className={cx(styles.card, m.isCurrent && styles.current)}
      data-week={monday}
      aria-label={weekTitle(monday)}
      style={style}
    >
      <WeekHeader
        monday={monday}
        summary={m.summary}
        isCurrent={m.isCurrent}
        flexEndHc={flexEndHc}
        booking={booking}
        lastWeekIds={m.lastWeekIds}
        dates={m.weekDates}
      />
      <div role="grid" aria-label={`${weekTitle(monday)} hours`} className={grid.grid}>
        <DayHeaderRow visible={visible} visibleEntries={m.visibleEntries} colClasses={colClasses} />
        <TimeRow
          visible={visible}
          visibleEntries={m.visibleEntries}
          colClasses={colClasses}
          today={m.today}
        />
        <WorkedRow
          visible={visible}
          colClasses={colClasses}
          today={m.today}
          workedHc={m.summary.workedHc}
          targetHc={m.summary.targetHc}
        />
        <ToAssignRow
          visible={visible}
          colClasses={colClasses}
          unassignedHc={m.summary.unassignedHc}
          overAllocatedHc={m.summary.overAllocatedHc}
          recentIds={pickerRecent}
        />
        {rows.map((row, i) => (
          <ProjectRow
            key={row.projectId}
            monday={monday}
            row={row}
            project={projectsById.get(row.projectId)}
            visible={visible}
            visibleEntries={m.visibleEntries}
            colClasses={colClasses}
            booked={booked}
            first={i === 0}
          />
        ))}
        <AddProjectRow
          monday={monday}
          visible={visible}
          today={m.today}
          excludeIds={m.shownIds}
          recentIds={m.recentIds}
        />
      </div>
    </section>
  )
}

export const WeekCard = memo(WeekCardImpl)
