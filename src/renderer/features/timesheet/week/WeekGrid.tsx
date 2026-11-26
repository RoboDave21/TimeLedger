/**
 * The grid of an expanded week segment: header rows (days and the week's
 * figures), one row per project, the rest row and the "Add project" button.
 * Columns: label | days | Whole week | Total. A split week shows the days of
 * the neighbouring month too, set apart (`otherMonth`): editable, but not
 * part of this segment's sums. Registers its cell layout (days, then the
 * Whole week column) for the keyboard navigation, which moves into the next
 * expanded week at the edges.
 */
import { useLayoutEffect, useMemo, useRef, type CSSProperties } from 'react'
import { addDays } from '@shared/calendar'
import { resolveTarget, projectIdOfKey } from '@shared/projects'
import type { IsoDate } from '@shared/types'
import { PROJECT_OTHER_COLOR } from '@renderer/common'
import { useBookedIndex, useProjectsById } from '@renderer/data'
import { useLanguage, useT } from '@renderer/i18n'
import { cx } from '@renderer/ui'
import { weekColumnKey, type GridWeek } from '../logic/gridNav'
import { segmentRangeLabel, weekTitle } from '../logic/weekLabel'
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
  const { segment, start, monday, visible, visibleInSegment } = model
  const booked = useBookedIndex()
  const t = useT()
  const lang = useLanguage()
  const projectsById = useProjectsById()
  // Day columns cover the whole ISO week; the Whole week column only this segment.
  const sunday = addDays(monday, 6)
  const inWeek = (d: IsoDate | null | undefined): IsoDate | null =>
    d && d >= monday && d <= sunday ? d : null
  const inSegment = (d: IsoDate | undefined): boolean =>
    !!d && d >= segment.range.from && d <= segment.range.to
  const selected = useTimesheetUi((s) => inWeek(s.panelDate))
  const flash = useTimesheetUi((s) => (s.flash?.wholeWeek ? null : inWeek(s.flash?.date)))
  const flashWeek = useTimesheetUi((s) => s.flash?.wholeWeek === true && inSegment(s.flash.date))

  // Rows keep their place while the week stays open (no jumping while typing).
  // A row whose project changed takes the old one's place (logic/weekRows.ts).
  const order = useRef<string[]>([])
  const place = useTimesheetUi((s) => s.rowPlace[start])
  const rows = useMemo(
    () => (order.current = stableOrder(order.current, model.rowIds, place)),
    [model.rowIds, place]
  )

  // A split week: the range of this month's part, named by Whole week and Total.
  const part = segment.partial
    ? segmentRangeLabel(lang, segment, model.saturdayHasData, model.sundayHasData)
    : null

  const colClasses = useMemo(
    () =>
      columnClasses(visible, model.visibleEntries, visibleInSegment, model.today, selected, flash),
    [visible, model.visibleEntries, visibleInSegment, model.today, selected, flash]
  )
  // Booked state of the segment each shown day belongs to (a split week has two).
  const weekState = model.summary.booking
  const colStates = useMemo(
    () => visibleInSegment.map((own) => (own ? weekState : model.otherBooking)),
    [visibleInSegment, weekState, model.otherBooking]
  )
  // Whole week and Total always share one width (--ts-pair-w); room the
  // reserve for extra weekend columns leaves free goes to both alike.
  const template = [
    'var(--ts-label-w)',
    ...visible.map((d) =>
      d.isWeekend && model.extraWeekend ? 'var(--ts-extra-w)' : 'var(--ts-day-w)'
    ),
    'minmax(var(--ts-pair-w), 1fr)',
    'minmax(var(--ts-pair-w), 1fr)'
  ].join(' ')

  // All shown days take part in the keyboard navigation (the other month's too).
  useLayoutEffect(() => {
    const layout: GridWeek = {
      monday: start,
      rows,
      days: [...visible.map((d) => d.date), weekColumnKey(start)]
    }
    registerWeekLayout(layout)
    return () => unregisterWeekLayout(start, layout)
  }, [start, rows, visible])
  // A new row is focused on a day of this month's part.
  const ownDays = useMemo(
    () => visible.filter((_, i) => visibleInSegment[i]),
    [visible, visibleInSegment]
  )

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
        part={part}
        today={model.today}
        summary={model.summary}
      />
      {rows.map((id, i) => (
        <ProjectRow
          key={id}
          segment={segment}
          projectId={id}
          target={resolveTarget(projectsById, id)}
          color={colors.get(projectIdOfKey(id)) ?? PROJECT_OTHER_COLOR}
          visible={visible}
          visibleEntries={model.visibleEntries}
          inSegment={visibleInSegment}
          weekAllocations={model.weekAllocations}
          segmentRestHc={model.summary.restHc}
          restCapHc={model.restCapHc}
          openHc={model.openHc}
          coveredHc={model.coveredHc}
          colClasses={colClasses}
          colStates={colStates}
          weekState={weekState}
          booked={booked}
          first={i === 0}
          rowIds={rows}
        />
      ))}
      <RestRow
        visible={visible}
        entries={model.visibleEntries}
        openHc={model.openHc}
        cover={model.cover}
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
