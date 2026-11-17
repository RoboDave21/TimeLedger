/**
 * A project row of an expanded week segment: colour dot, name and SAP code
 * (with a row menu), one hour cell per visible day, the "Whole week" cell -
 * the project's week-level hours, an ordinary hour cell that is not tied to a
 * day and never spread over the days - and the read-only "Total" (day hours
 * of this segment + week-level hours). Days of the neighbouring month (split
 * week) are editable like the others but not counted in Total; their "fill
 * the rest" is capped by their own segment's rest. The row menu's actions
 * (fill every day, clear) touch only this month's days and the segment's
 * week-level hours (state/weekEdits.ts).
 */
import { memo } from 'react'
import { MoreHorizontal } from 'lucide-react'
import { bookedHc, type BookedIndex } from '@shared/booking'
import type { WeekSegment } from '@shared/calendar'
import type { DayComputed } from '@shared/rules'
import type { Allocation, DayEntry, Hc, Project } from '@shared/types'
import { batch, fillWeekRemaining } from '@renderer/data'
import { CategoryDot, HoursValue } from '@renderer/common'
import { useLanguage, useT } from '@renderer/i18n'
import { cx, DropdownMenu, IconButton } from '@renderer/ui'
import { dayName } from '../logic/weekLabel'
import { projectHcIn, projectHcOn, projectNoteOn } from '../logic/weekSummary'
import { clearProjectRow, fillEveryDay } from '../state/weekEdits'
import { GridRow } from './GridRow'
import { HoursCell } from './HoursCell'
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
  /** Rest of the whole segment (the Whole week placeholder). */
  segmentRestHc: Hc
  /** Parallel to `visible`: rest of the segment each day belongs to (caps "fill the rest"). */
  restCapHc: Hc[]
  colClasses: string[]
  booked: BookedIndex
  first: boolean
}

function ProjectRowImpl(p: ProjectRowProps) {
  const { segment, projectId: id, project, visible } = p
  const start = segment.range.from
  const t = useT()
  const lang = useLanguage()
  const name = project?.name ?? t('common.unknownProject')
  const values = p.visibleEntries.map((e) => projectHcOn(e, id))
  const dayTotal = values.reduce((sum, hc, i) => (p.inSegment[i] ? sum + hc : sum), 0)
  const weekHc = projectHcIn(p.weekAllocations, id)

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
          aria-label={t('timesheet.row.actionsLabel', { name })}
          items={[
            { label: t('timesheet.row.fillEveryDay'), onSelect: () => fillEveryDay(segment, id) },
            {
              label: t('timesheet.row.fillAsWeek'),
              onSelect: () => batch('fillAsWeekHours', () => fillWeekRemaining(start, id))
            },
            {
              label: t('timesheet.row.clearRow'),
              disabled: dayTotal === 0 && weekHc === 0,
              onSelect: () => clearProjectRow(segment, id)
            }
          ]}
          trigger={(props) => (
            <IconButton
              {...props}
              icon={MoreHorizontal}
              size="sm"
              label={t('timesheet.row.actions')}
            />
          )}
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
          ariaLabel={t('timesheet.row.weekCell', { name })}
          className={cx(grid.cell, grid.weekCol)}
        />
      }
      total={
        dayTotal + weekHc > 0 && <HoursValue hc={dayTotal + weekHc} trimZeros dimZero={false} />
      }
      totalLabel={t('timesheet.row.total', { name })}
    >
      {visible.map((d, i) => (
        <HoursCell
          key={d.date}
          date={d.date}
          projectId={id}
          hc={values[i]}
          note={projectNoteOn(p.visibleEntries[i], id)}
          bookedHc={bookedHc(p.booked, d.date, id)}
          remainingHc={Math.max(0, Math.min(d.unassignedHc, p.restCapHc[i]))}
          weekFull={d.unassignedHc > 0 && p.restCapHc[i] <= 0}
          ariaLabel={t('timesheet.row.dayCell', { name, day: dayName(lang, d.date) })}
          className={p.colClasses[i]}
        />
      ))}
    </GridRow>
  )
}

export const ProjectRow = memo(ProjectRowImpl)
