/**
 * A project row of an expanded week segment: colour dot, name and SAP code
 * (with a row menu), one hour cell per visible day of the segment (days of
 * the neighbouring month are empty placeholders), the "Whole week" cell - the
 * project's week-level hours, an ordinary hour cell that is not tied to a day
 * and never spread over the days - and the read-only "Total" (day hours +
 * week-level hours).
 */
import { memo } from 'react'
import { MoreHorizontal } from 'lucide-react'
import { bookedHc, type BookedIndex } from '@shared/booking'
import type { WeekSegment } from '@shared/calendar'
import type { DayComputed } from '@shared/rules'
import type { Allocation, DayEntry, Hc, Project } from '@shared/types'
import { batch, fillRemaining, fillWeekRemaining } from '@renderer/data'
import { CategoryDot, HoursValue } from '@renderer/common'
import { cx, DropdownMenu, IconButton } from '@renderer/ui'
import { dayName } from '../logic/weekLabel'
import { projectHcIn, projectHcOn, projectNoteOn } from '../logic/weekSummary'
import { clearProjectRow } from '../state/weekEdits'
import { GridRow } from './GridRow'
import { HoursCell } from './HoursCell'
import { OtherMonthCell } from './OtherMonthCell'
import grid from './WeekGrid.module.css'
import styles from './ProjectRow.module.css'

export interface ProjectRowProps {
  segment: WeekSegment
  projectId: string
  project: Project | undefined
  color: string
  visible: DayComputed[]
  visibleEntries: (DayEntry | undefined)[]
  /** Parallel to `visible`: the column is a day of this segment. */
  inSegment: boolean[]
  weekAllocations: Allocation[]
  /** Rest of the whole segment (caps "fill the rest" of a day; the Whole week placeholder). */
  segmentRestHc: Hc
  colClasses: string[]
  booked: BookedIndex
  first: boolean
}

function ProjectRowImpl(p: ProjectRowProps) {
  const { segment, projectId: id, project, visible } = p
  const start = segment.range.from
  const name = project?.name ?? 'Unknown project'
  const values = p.visibleEntries.map((e) => projectHcOn(e, id))
  const dayTotal = values.reduce((sum, hc, i) => (p.inSegment[i] ? sum + hc : sum), 0)
  const weekHc = projectHcIn(p.weekAllocations, id)

  const fillDays = (): void =>
    batch('Fill the rest of the week', () => {
      visible.forEach((d, i) => {
        if (p.inSegment[i]) fillRemaining(d.date, id)
      })
    })

  const label = (
    <>
      <span
        className={styles.name}
        title={project ? `${project.name} ${project.code}`.trim() : name}
      >
        <CategoryDot color={p.color} />
        <span className={cx(styles.projectName, project?.status === 'archived' && styles.archived)}>
          {name}
        </span>
        {project?.code && <span className={styles.code}>{project.code}</span>}
      </span>
      <span className={styles.actions}>
        <DropdownMenu
          aria-label={`${name} actions`}
          items={[
            { label: 'Fill the rest of every day', onSelect: fillDays },
            { label: 'Fill the rest as week hours', onSelect: () => fillWeekRemaining(start, id) },
            {
              label: 'Clear row',
              disabled: dayTotal === 0 && weekHc === 0,
              onSelect: () => clearProjectRow(segment, id)
            }
          ]}
          trigger={(t) => <IconButton {...t} icon={MoreHorizontal} size="sm" label="Row actions" />}
        />
      </span>
    </>
  )

  return (
    <GridRow
      label={label}
      className={cx(grid.projectRow, p.first && grid.firstProject)}
      week={
        <HoursCell
          date={start}
          weekStart={start}
          projectId={id}
          hc={weekHc}
          bookedHc={bookedHc(p.booked, start, id, 'week')}
          remainingHc={p.segmentRestHc}
          ariaLabel={`${name}, whole week, hours`}
          className={cx(grid.cell, grid.weekCol)}
        />
      }
      total={
        dayTotal + weekHc > 0 && <HoursValue hc={dayTotal + weekHc} trimZeros dimZero={false} />
      }
      totalLabel={`${name}, total of the week`}
    >
      {visible.map((d, i) =>
        p.inSegment[i] ? (
          <HoursCell
            key={d.date}
            date={d.date}
            projectId={id}
            hc={values[i]}
            note={projectNoteOn(p.visibleEntries[i], id)}
            bookedHc={bookedHc(p.booked, d.date, id)}
            remainingHc={Math.min(d.unassignedHc, p.segmentRestHc)}
            ariaLabel={`${name}, ${dayName(d.date)}, hours`}
            className={p.colClasses[i]}
          />
        ) : (
          <OtherMonthCell key={d.date} className={p.colClasses[i]} />
        )
      )}
    </GridRow>
  )
}

export const ProjectRow = memo(ProjectRowImpl)
