/**
 * A project row of an expanded week segment: colour dot, name ("Project ·
 * Sub-position" for a sub-position, the sub-position muted) and receiver
 * (with a row menu), one hour cell per visible day, the "Whole week" cell -
 * the project's week-level hours, an ordinary hour cell that is not tied to a
 * day and never spread over the days - and the read-only "Total" (day hours
 * of this segment + week-level hours). Days of the neighbouring month (split
 * week) are editable like the others but not counted in Total; their "fill
 * the rest" is capped by their own segment's rest. A day cell's "fill the
 * rest" (and its "Rest" hint) is the day's open rest - what the week-level
 * hours of its part do not cover - as the rest row shows it. The name is a
 * field: a click (or F2, or the row menu) changes the row's project
 * (RowProjectSwap). The row menu's actions (change project, fill every day,
 * clear) touch only this month's days and the segment's week-level hours
 * (state/weekEdits.ts, state/rowSwap.ts).
 */
import { memo } from 'react'
import { ArrowLeftRight, MoreHorizontal } from 'lucide-react'
import { bookedDocumentNos, bookedHc, type BookedIndex } from '@shared/booking'
import type { WeekSegment } from '@shared/calendar'
import type { DayComputed } from '@shared/rules'
import {
  fullReceiver,
  isUnnamed,
  projectName as nameOf,
  type ResolvedTarget
} from '@shared/projects'
import type { Allocation, DayEntry, Hc } from '@shared/types'
import { batch, fillWeekRemaining, useAppStore } from '@renderer/data'
import { CategoryDot, HoursValue } from '@renderer/common'
import { useLanguage, useT } from '@renderer/i18n'
import { cx, DropdownMenu, IconButton } from '@renderer/ui'
import { dayName } from '../logic/weekLabel'
import { projectHcIn, projectHcOn, projectNoteOn } from '../logic/weekSummary'
import { openRowSwap, useTimesheetUi } from '../state/timesheetUi'
import { clearProjectRow, fillEveryDay } from '../state/weekEdits'
import { GridRow } from './GridRow'
import { HoursCell } from './HoursCell'
import { RowProjectSwap } from './RowProjectSwap'
import grid from './WeekGrid.module.css'
import styles from './ProjectRow.module.css'

export interface ProjectRowProps {
  segment: WeekSegment
  /** The row's target key (project, or project + sub-position). */
  projectId: string
  target: ResolvedTarget | undefined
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
  /** Parallel to `visible`: the day's open rest after the week's cover (the rest row's figure). */
  openHc: Hc[]
  /** Parallel to `visible`: hours of the day's rest covered by its part's week-level hours. */
  coveredHc: Hc[]
  colClasses: string[]
  booked: BookedIndex
  first: boolean
  /** The week's rows (the "Change project" search marks them "already in this week"). */
  rowIds: readonly string[]
}

function ProjectRowImpl(p: ProjectRowProps) {
  const { segment, projectId: id, target, visible } = p
  const project = target?.project
  const sub = target?.subPosition
  const start = segment.range.from
  const t = useT()
  const lang = useLanguage()
  const bookings = useAppStore((s) => s.data.bookings)
  const unnamed = project !== undefined && isUnnamed(project)
  const projectName = project ? nameOf(project) : t('common.unknownProject')
  const name = sub ? `${projectName} · ${sub.name}` : projectName
  // A project with only its number shows it once (as its name).
  const receiver = project && !(unnamed && !sub) ? fullReceiver(project, sub) : ''
  const values = p.visibleEntries.map((e) => projectHcOn(e, id))
  const dayTotal = values.reduce((sum, hc, i) => (p.inSegment[i] ? sum + hc : sum), 0)
  const weekHc = projectHcIn(p.weekAllocations, id)
  const flash = useTimesheetUi((s) => s.rowFlash?.start === start && s.rowFlash.id === id)

  const label = (
    <>
      <RowProjectSwap
        segment={segment}
        id={id}
        name={name}
        title={`${name} ${receiver}`.trim()}
        rowIds={p.rowIds}
      >
        <span className={styles.name}>
          <CategoryDot color={p.color} />
          <span
            className={cx(
              styles.projectName,
              (project?.status === 'archived' || unnamed) && styles.archived
            )}
          >
            {projectName}
          </span>
          {sub && <span className={styles.subName}>· {sub.name}</span>}
          {receiver && <span className={styles.code}>{receiver}</span>}
        </span>
      </RowProjectSwap>
      <span className={styles.actions}>
        <DropdownMenu
          aria-label={t('timesheet.row.actionsLabel', { name })}
          items={[
            {
              label: t('timesheet.swap.menu'),
              icon: ArrowLeftRight,
              shortcut: 'F2',
              onSelect: () => openRowSwap(start, id)
            },
            { type: 'separator' },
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
      className={cx(grid.projectRow, p.first && grid.firstProject, flash && grid.flashRow)}
      week={
        <HoursCell
          date={start}
          weekStart={start}
          projectId={id}
          hc={weekHc}
          bookedHc={bookedHc(p.booked, start, id, 'week')}
          bookedDocs={bookedDocumentNos(bookings, start, id, 'week')}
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
          bookedDocs={bookedDocumentNos(bookings, d.date, id)}
          remainingHc={Math.max(0, Math.min(p.openHc[i], p.restCapHc[i]))}
          weekFull={p.openHc[i] > 0 && p.restCapHc[i] <= 0}
          weekCovered={p.coveredHc[i] > 0 && p.openHc[i] === 0}
          ariaLabel={t('timesheet.row.dayCell', { name, day: dayName(lang, d.date) })}
          className={p.colClasses[i]}
        />
      ))}
    </GridRow>
  )
}

export const ProjectRow = memo(ProjectRowImpl)
