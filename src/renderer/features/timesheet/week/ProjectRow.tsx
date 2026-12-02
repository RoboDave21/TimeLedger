/**
 * A project row of an expanded week segment: its label (RowLabel: colour dot,
 * name left, receiver right) with a row menu, one hour cell per visible day, the "Whole week" cell -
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
 * (state/weekEdits.ts, state/rowSwap.ts); its "Edit project" opens the
 * project's edit dialog on the Projects screen (Back returns to this month).
 */
import { memo } from 'react'
import { ArrowLeftRight, MoreHorizontal, Pencil } from 'lucide-react'
import {
  bookedDocumentNos,
  bookedHc,
  type BookedIndex,
  type DayBookingStatus
} from '@shared/booking'
import type { WeekSegment } from '@shared/calendar'
import type { DayComputed } from '@shared/rules'
import { fullReceiver, type ResolvedTarget } from '@shared/projects'
import type { Allocation, DayEntry, Hc } from '@shared/types'
import { goTo } from '@renderer/app/navStore'
import { batch, fillWeekRemaining, useAppStore } from '@renderer/data'
import { HoursValue } from '@renderer/common'
import { useLanguage, useT } from '@renderer/i18n'
import { cx, DropdownMenu, IconButton } from '@renderer/ui'
import { rowLabelParts } from '../logic/rowLabel'
import { dayName } from '../logic/weekLabel'
import { projectHcIn, projectHcOn, projectNoteOn } from '../logic/weekSummary'
import { useWeekCellFlash } from '../state/monthCardUi'
import { openRowSwap, useTimesheetUi } from '../state/timesheetUi'
import { clearProjectRow, fillEveryDay } from '../state/weekEdits'
import { GridRow } from './GridRow'
import { HoursCell } from './HoursCell'
import { RowLabel } from './RowLabel'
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
  /** Parallel to `visible`: booked state of the segment each day belongs to. */
  colStates: DayBookingStatus[]
  /** Booked state of this segment (its Whole week cell). */
  weekState: DayBookingStatus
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
  // The receiver as SAP spelled it in this week (AG / MAG).
  const parts = rowLabelParts(project, sub, t('common.unknownProject'), start)
  // Accessible name and tooltip: "Project · Sub-position" (a number-only one by its number).
  const name = sub ? `${parts.name} · ${parts.subName ?? sub.name}` : parts.name
  const tipName = parts.subName ? `${parts.name} · ${parts.subName}` : parts.name
  const receiver = project && !parts.nameIsCode ? fullReceiver(project, sub, parts.base) : ''
  const values = p.visibleEntries.map((e) => projectHcOn(e, id))
  const dayTotal = values.reduce((sum, hc, i) => (p.inSegment[i] ? sum + hc : sum), 0)
  const weekHc = projectHcIn(p.weekAllocations, id)
  const flash = useTimesheetUi((s) => s.rowFlash?.start === start && s.rowFlash.id === id)
  // After a spread of the "Whole month" card its changed Whole week cells light up.
  const weekFlash = useWeekCellFlash(start, id)

  const label = (
    <>
      <RowProjectSwap
        segment={segment}
        id={id}
        name={name}
        title={
          <>
            <b>{tipName}</b>
            {receiver && <div className="num">{receiver}</div>}
            {sub && !parts.subName && !parts.nameIsCode && (
              <div>{t('timesheet.row.subUnnamed')}</div>
            )}
          </>
        }
        rowIds={p.rowIds}
      >
        <RowLabel parts={parts} color={p.color} muted={project?.status === 'archived'} />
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
            {
              // The project's page with its edit dialog (e.g. to add a missing name); Back returns here.
              label: t('timesheet.row.editProject'),
              icon: Pencil,
              disabled: !project,
              onSelect: () => project && goTo('projects', { projectId: project.id })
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
          weekState={p.weekState}
          rowName={name}
          remainingHc={p.segmentRestHc}
          ariaLabel={t('timesheet.row.weekCell', { name })}
          className={cx(grid.cell, grid.weekCol, weekFlash && grid.flash)}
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
          weekState={p.colStates[i]}
          rowName={name}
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
