/**
 * A project row of a week card: label with a row menu, one hour cell per
 * visible day, row total. Suggested rows look quieter and can be hidden.
 */
import { memo } from 'react'
import { MoreHorizontal, X } from 'lucide-react'
import { bookedHc, type BookedIndex } from '@shared/booking'
import type { DayComputed } from '@shared/rules'
import type { DayEntry, IsoDate, Project } from '@shared/types'
import { batch, fillRemaining, setAllocation } from '@renderer/data'
import { HoursValue, ProjectLabel } from '@renderer/common'
import { cx, DropdownMenu, IconButton } from '@renderer/ui'
import { dayName } from '../logic/weekLabel'
import type { WeekRow } from '../logic/weekRows'
import { projectHcOn, projectNoteOn } from '../logic/weekSummary'
import { addRows, dismissSuggestion, removeAddedRow } from '../state/timesheetUi'
import { GridRow } from './GridRow'
import { HoursCell } from './HoursCell'
import grid from './WeekGrid.module.css'
import styles from './ProjectRow.module.css'

export interface ProjectRowProps {
  monday: IsoDate
  row: WeekRow
  project: Project | undefined
  visible: DayComputed[]
  visibleEntries: (DayEntry | undefined)[]
  colClasses: string[]
  booked: BookedIndex
  first: boolean
}

function ProjectRowImpl(p: ProjectRowProps) {
  const { monday, row, project, visible } = p
  const id = row.projectId
  const name = project?.name ?? 'Unknown project'
  const values = p.visibleEntries.map((e) => projectHcOn(e, id))
  const total = values.reduce((a, b) => a + b, 0)

  const fillWeek = (): void =>
    batch('Fill the rest of the week', () => {
      for (const d of visible) fillRemaining(d.date, id)
    })
  const clearRow = (): void => {
    // Keep the (now empty) row visible so the user can fill it again.
    addRows(monday, [id])
    batch('Clear row', () => {
      for (const d of visible) setAllocation(d.date, id, 0)
    })
  }

  const label = (
    <>
      <span className={cx(styles.name, row.kind === 'suggested' && styles.suggested)}>
        {project ? <ProjectLabel project={project} showCode={false} /> : name}
        {project?.code && <span className={styles.code}>{project.code}</span>}
      </span>
      <span className={styles.actions}>
        {row.kind === 'suggested' ? (
          <IconButton
            icon={X}
            size="sm"
            label="Hide this suggestion for this week"
            onClick={() => dismissSuggestion(monday, id)}
          />
        ) : (
          <DropdownMenu
            aria-label={`${name} actions`}
            items={[
              { label: 'Fill the rest of every day', onSelect: fillWeek },
              { label: 'Clear row', disabled: total === 0, onSelect: clearRow },
              ...(total === 0 && row.kind === 'added'
                ? [{ label: 'Remove row', onSelect: () => removeAddedRow(monday, id) }]
                : [])
            ]}
            trigger={(t) => (
              <IconButton {...t} icon={MoreHorizontal} size="sm" label="Row actions" />
            )}
          />
        )}
      </span>
    </>
  )

  return (
    <GridRow
      label={label}
      className={cx(grid.projectRow, p.first && grid.firstProject)}
      total={<HoursValue hc={total} zeroText="" />}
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
