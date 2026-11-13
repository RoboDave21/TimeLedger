/**
 * The grid of an expanded week: day header row, one row per project, the
 * rest row and the "+ project" chips. Registers its cell layout for the
 * keyboard navigation, which moves into the next expanded week at the edges.
 */
import { useLayoutEffect, useMemo, useRef, type CSSProperties } from 'react'
import { addDays } from '@shared/calendar'
import type { IsoDate } from '@shared/types'
import { PROJECT_OTHER_COLOR } from '@renderer/common'
import { useBookedIndex, useProjectsById } from '@renderer/data'
import type { GridWeek } from '../logic/gridNav'
import { weekTitle } from '../logic/weekLabel'
import { stableOrder } from '../logic/weekRows'
import { registerWeekLayout, unregisterWeekLayout } from '../state/gridFocus'
import { useTimesheetUi } from '../state/timesheetUi'
import { AddRowChips } from './AddRowChips'
import { columnClasses } from './columnClasses'
import { DayHeaderRow } from './DayHeaderRow'
import { ProjectRow } from './ProjectRow'
import { RestRow } from './RestRow'
import type { WeekModel } from './useWeekModel'
import grid from './WeekGrid.module.css'

export interface WeekGridProps {
  model: WeekModel
  colors: ReadonlyMap<string, string>
  /** Month (1..12) the week belongs to. */
  month: number
}

export function WeekGrid({ model, colors, month }: WeekGridProps) {
  const { monday, visible } = model
  const booked = useBookedIndex()
  const projectsById = useProjectsById()
  const sunday = addDays(monday, 6)
  const inWeek = (d: IsoDate | null | undefined): IsoDate | null =>
    d && d >= monday && d <= sunday ? d : null
  const selected = useTimesheetUi((s) => inWeek(s.panelDate))
  const flash = useTimesheetUi((s) => inWeek(s.flash?.date))

  // Rows keep their place while the week stays open (no jumping while typing).
  const order = useRef<string[]>([])
  const rows = useMemo(
    () => (order.current = stableOrder(order.current, model.rowIds)),
    [model.rowIds]
  )

  const colClasses = useMemo(
    () => columnClasses(visible, model.today, selected, flash),
    [visible, model.today, selected, flash]
  )
  const template = [
    'var(--ts-label-w)',
    ...visible.map((d) =>
      d.isWeekend && model.extraWeekend ? 'var(--ts-extra-w)' : 'var(--ts-day-w)'
    ),
    'minmax(var(--ts-total-w), 1fr)'
  ].join(' ')

  useLayoutEffect(() => {
    const layout: GridWeek = { monday, rows, days: visible.map((d) => d.date) }
    registerWeekLayout(layout)
    return () => unregisterWeekLayout(monday, layout)
  }, [monday, rows, visible])

  return (
    <div
      role="grid"
      aria-label={`${weekTitle(monday)} hours`}
      className={grid.grid}
      style={{ '--ts-cols': template } as CSSProperties}
    >
      <DayHeaderRow
        visible={visible}
        visibleEntries={model.visibleEntries}
        colClasses={colClasses}
        colors={colors}
        month={month}
        today={model.today}
        weekWorkedHc={model.summary.workedHc}
      />
      {rows.map((id, i) => (
        <ProjectRow
          key={id}
          monday={monday}
          projectId={id}
          project={projectsById.get(id)}
          color={colors.get(id) ?? PROJECT_OTHER_COLOR}
          visible={visible}
          visibleEntries={model.visibleEntries}
          days={model.days}
          entries={model.entries}
          colClasses={colClasses}
          booked={booked}
          first={i === 0}
        />
      ))}
      <RestRow visible={visible} colClasses={colClasses} today={model.today} />
      <AddRowChips
        monday={monday}
        visible={visible}
        today={model.today}
        chipIds={model.chipIds}
        projectsById={projectsById}
        shownIds={rows}
        recentIds={model.recentIds}
      />
    </div>
  )
}
