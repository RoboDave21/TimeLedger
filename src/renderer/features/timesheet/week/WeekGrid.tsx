/**
 * The grid of an expanded week segment: header rows (days and the week's
 * figures), one row per project, the rest row and the "Add project" button.
 * Columns: label | days | Whole week | Total. Weekdays of the neighbouring
 * month are empty placeholders. Registers its cell layout (days, then the
 * Whole week column) for the keyboard navigation, which moves into the next
 * expanded week at the edges.
 */
import { useLayoutEffect, useMemo, useRef, type CSSProperties } from 'react'
import { addDays } from '@shared/calendar'
import type { IsoDate } from '@shared/types'
import { PROJECT_OTHER_COLOR } from '@renderer/common'
import { useBookedIndex, useProjectsById } from '@renderer/data'
import { useLanguage, useT } from '@renderer/i18n'
import { cx } from '@renderer/ui'
import { weekColumnKey, type GridWeek } from '../logic/gridNav'
import { weekTitle } from '../logic/weekLabel'
import { stableOrder } from '../logic/weekRows'
import { registerWeekLayout, unregisterWeekLayout } from '../state/gridFocus'
import { useTimesheetUi } from '../state/timesheetUi'
import { AddProjectButton } from './AddProjectButton'
import { columnClasses } from './columnClasses'
import { DayHeaderRow } from './DayHeaderRow'
import { ProjectRow } from './ProjectRow'
import { RestRow } from './RestRow'
import type { WeekModel } from './useWeekModel'
import grid from './WeekGrid.module.css'

export interface WeekGridProps {
  model: WeekModel
  colors: ReadonlyMap<string, string>
}

export function WeekGrid({ model, colors }: WeekGridProps) {
  const { segment, start, visible, visibleInSegment } = model
  const booked = useBookedIndex()
  const t = useT()
  const lang = useLanguage()
  const projectsById = useProjectsById()
  const inWeek = (d: IsoDate | null | undefined): IsoDate | null =>
    d && d >= segment.range.from && d <= segment.range.to ? d : null
  const selected = useTimesheetUi((s) => inWeek(s.panelDate))
  const flash = useTimesheetUi((s) => (s.flash?.wholeWeek ? null : inWeek(s.flash?.date)))
  const flashWeek = useTimesheetUi((s) => s.flash?.wholeWeek === true && !!inWeek(s.flash.date))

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
    'var(--ts-day-w)',
    'minmax(var(--ts-total-w), 1fr)'
  ].join(' ')

  // Only the segment's own days take part in the keyboard navigation.
  const ownDays = useMemo(
    () => visible.filter((_, i) => visibleInSegment[i]),
    [visible, visibleInSegment]
  )
  useLayoutEffect(() => {
    const layout: GridWeek = {
      monday: start,
      rows,
      days: [...ownDays.map((d) => d.date), weekColumnKey(start)]
    }
    registerWeekLayout(layout)
    return () => unregisterWeekLayout(start, layout)
  }, [start, rows, ownDays])

  return (
    <div
      role="grid"
      aria-label={t('timesheet.week.gridLabel', { week: weekTitle(lang, segment.monday) })}
      className={cx(grid.grid, flashWeek && grid.flashWeek)}
      style={{ '--ts-cols': template } as CSSProperties}
    >
      <DayHeaderRow
        visible={visible}
        visibleEntries={model.visibleEntries}
        inSegment={visibleInSegment}
        colClasses={colClasses}
        colors={colors}
        today={model.today}
        summary={model.summary}
      />
      {rows.map((id, i) => (
        <ProjectRow
          key={id}
          segment={segment}
          projectId={id}
          project={projectsById.get(id)}
          color={colors.get(id) ?? PROJECT_OTHER_COLOR}
          visible={visible}
          visibleEntries={model.visibleEntries}
          inSegment={visibleInSegment}
          weekAllocations={model.weekAllocations}
          segmentRestHc={model.summary.restHc}
          colClasses={colClasses}
          booked={booked}
          first={i === 0}
        />
      ))}
      <RestRow
        visible={visible}
        entries={model.visibleEntries}
        inSegment={visibleInSegment}
        summary={model.summary}
        colClasses={colClasses}
        today={model.today}
      />
      <AddProjectButton
        weekKey={start}
        recentBefore={addDays(segment.range.to, 1)}
        visible={ownDays}
        today={model.today}
        shownIds={rows}
      />
    </div>
  )
}
