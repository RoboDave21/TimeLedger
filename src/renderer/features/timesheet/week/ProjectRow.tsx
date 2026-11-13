/**
 * A project row of an expanded week: colour dot, name and SAP code (with a
 * row menu), one hour cell per visible day, and the editable week total.
 */
import { memo } from 'react'
import { MoreHorizontal } from 'lucide-react'
import { bookedHc, type BookedIndex } from '@shared/booking'
import type { DayComputed } from '@shared/rules'
import type { DayEntry, IsoDate, Project } from '@shared/types'
import { batch, fillRemaining } from '@renderer/data'
import { CategoryDot } from '@renderer/common'
import { cx, DropdownMenu, IconButton } from '@renderer/ui'
import { dayName } from '../logic/weekLabel'
import { projectHcOn, projectNoteOn } from '../logic/weekSummary'
import { applyWeekTotal } from '../state/weekEdits'
import { GridRow } from './GridRow'
import { HoursCell } from './HoursCell'
import { WeekTotalCell } from './WeekTotalCell'
import grid from './WeekGrid.module.css'
import styles from './ProjectRow.module.css'

export interface ProjectRowProps {
  monday: IsoDate
  projectId: string
  project: Project | undefined
  color: string
  visible: DayComputed[]
  visibleEntries: (DayEntry | undefined)[]
  /** All 7 days and entries (for distributing a week total). */
  days: DayComputed[]
  entries: (DayEntry | undefined)[]
  colClasses: string[]
  booked: BookedIndex
  first: boolean
}

function ProjectRowImpl(p: ProjectRowProps) {
  const { monday, projectId: id, project, visible } = p
  const name = project?.name ?? 'Unknown project'
  const values = p.visibleEntries.map((e) => projectHcOn(e, id))
  const total = values.reduce((a, b) => a + b, 0)
  const setTotal = (hc: number): void => applyWeekTotal(monday, id, p.days, p.entries, hc)

  const fillWeek = (): void =>
    batch('Fill the rest of the week', () => {
      for (const d of visible) fillRemaining(d.date, id)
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
            { label: 'Fill the rest of every day', onSelect: fillWeek },
            { label: 'Clear row', disabled: total === 0, onSelect: () => setTotal(0) }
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
      total={
        <WeekTotalCell
          monday={monday}
          projectId={id}
          name={name}
          totalHc={total}
          onCommit={setTotal}
        />
      }
    >
      {visible.map((d, i) => (
        <HoursCell
          key={d.date}
          date={d.date}
          projectId={id}
          hc={values[i]}
          note={projectNoteOn(p.visibleEntries[i], id)}
          bookedHc={bookedHc(p.booked, d.date, id)}
          remainingHc={d.unassignedHc}
          ariaLabel={`${name}, ${dayName(d.date)}, hours`}
          className={p.colClasses[i]}
        />
      ))}
    </GridRow>
  )
}

export const ProjectRow = memo(ProjectRowImpl)
