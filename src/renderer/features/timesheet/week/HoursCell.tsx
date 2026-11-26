/**
 * One editable hour cell: project x day, or - with `weekStart` - the project's
 * "Whole week" cell (week-level hours of the segment, not tied to a day).
 * Both look and behave alike. Keyboard: Enter/arrows/Tab move (also into the
 * next expanded week), R / Space / double-click fill the rest (of the day, or
 * of the week segment), Delete on the selected value clears it, Escape
 * reverts, F2 changes the row's project (the search of RowProjectSwap). Right-click offers Fill the rest, Clear and (day cells) Note. A
 * focused empty cell shows "Rest 0.8" and a small R key hint, so the shortcut
 * can be discovered. See docs/features/timesheet.md.
 */
import { memo, useRef, useState, type KeyboardEvent } from 'react'
import type { DayBookingStatus } from '@shared/booking'
import type { Hc, IsoDate } from '@shared/types'
import { fillRemaining, fillWeekRemaining, setAllocation } from '@renderer/data'
import { useFormat, useT } from '@renderer/i18n'
import { HoursInput, toast, Tooltip } from '@renderer/ui'
import { cellKey, weekColumnKey, type GridMove } from '../logic/gridNav'
import { cellBookingMark, isFirstBookedEdit } from '../logic/weekBooking'
import { moveFocus } from '../state/gridFocus'
import { openRowSwap } from '../state/timesheetUi'
import { setWeekHours } from '../state/weekEdits'
import { useTimesheetMenu } from '../state/TimesheetMenuProvider'
import { bookedText, CellBookingDot, toastBookedEdit } from './cellBooking'
import { CellNotePopover } from './CellNotePopover'
import { RestHint } from './RestHint'
import styles from './HoursCell.module.css'

export interface HoursCellProps {
  /** The day of a day cell (ignored for a week cell). */
  date: IsoDate
  /** Set for the "Whole week" cell: the segment start (week-level hours). */
  weekStart?: IsoDate
  projectId: string
  /** Hours of the project on this day / its week-level hours (0 = none). */
  hc: Hc
  note?: string
  /** Hours booked in SAP for this cell (0 = not booked). */
  bookedHc: Hc
  /** SAP document number(s) of that booking ('' or omitted = none known). */
  bookedDocs?: string
  /** Booked state of the week segment the cell belongs to (its mark, the toast). */
  weekState: DayBookingStatus
  /** "Plant Alpha · Design" (the toast after changing booked hours). */
  rowName: string
  /** What "fill the rest" would add ("Rest 0.8" placeholder when the cell is empty). */
  remainingHc: Hc
  /** Day cell: the day has a rest, but the week segment has none (R explains why nothing happens). */
  weekFull?: boolean
  /** Day cell: the day's rest is covered by the Whole week column (R explains why nothing happens). */
  weekCovered?: boolean
  /** "Plant Alpha, Tuesday 10 November, hours" */
  ariaLabel: string
  /** Column classes (today, weekend, ...). */
  className: string
}

const NAV_KEYS: Record<string, GridMove> = { ArrowUp: 'up', ArrowDown: 'down' }

/** Week-level hours may be larger than a day (7 x 24 h). */
const MAX_WEEK_HC: Hc = 7 * 2400

function HoursCellImpl(p: HoursCellProps) {
  const { date, weekStart, projectId, hc } = p
  const openMenu = useTimesheetMenu()
  const t = useT()
  const fmt = useFormat()
  const wrapRef = useRef<HTMLDivElement>(null)
  const [noteOpen, setNoteOpen] = useState(false)
  const pos = { date: weekStart ? weekColumnKey(weekStart) : date, projectId }

  const changedBooked = (v: Hc): void => {
    if (isFirstBookedEdit(hc, v, p.bookedHc, p.weekState))
      toastBookedEdit(p.rowName, weekStart ? null : date, hc, v)
  }
  const set = (v: Hc): void => {
    if (weekStart) setWeekHours(weekStart, projectId, v)
    else setAllocation(date, projectId, v)
    changedBooked(v)
  }
  const fill = (): void => {
    const added = weekStart
      ? fillWeekRemaining(weekStart, projectId)
      : fillRemaining(date, projectId)
    if (added > 0) changedBooked(hc + added)
    else if (weekStart) toast.info(t('timesheet.cell.nothingLeftWeek'))
    else {
      toast.info(
        t(
          p.weekCovered
            ? 'timesheet.cell.coveredByWeek'
            : p.weekFull
              ? 'timesheet.cell.weekFull'
              : 'timesheet.cell.nothingLeftDay'
        )
      )
    }
  }

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>): void => {
    if (e.ctrlKey || e.altKey || e.metaKey) return
    const el = e.currentTarget
    const pending = el.dataset.pending === 'true'
    const start = el.selectionStart ?? 0
    const end = el.selectionEnd ?? 0
    const allSelected = start === 0 && end === el.value.length
    const nav = NAV_KEYS[e.key]
    // The card's segment start names the row (a split week shows a day in two cards).
    const card = el.closest('[data-week]')?.getAttribute('data-week')
    if (e.key === 'F2' && card) {
      e.preventDefault()
      openRowSwap(card, projectId, pos)
    } else if (nav) {
      e.preventDefault()
      moveFocus(pos, nav)
    } else if (e.key === 'Enter') {
      // HoursInput has already committed the value.
      e.preventDefault()
      moveFocus(pos, e.shiftKey ? 'up' : 'down')
    } else if (e.key === 'Tab') {
      if (moveFocus(pos, e.shiftKey ? 'prev' : 'next')) e.preventDefault()
    } else if (e.key === 'ArrowLeft' && (allSelected || end === 0)) {
      e.preventDefault()
      moveFocus(pos, 'left')
    } else if (e.key === 'ArrowRight' && (allSelected || start === el.value.length)) {
      e.preventDefault()
      moveFocus(pos, 'right')
    } else if (e.key === 'r' || e.key === 'R' || e.key === ' ') {
      e.preventDefault()
      // While the user is typing a number, R/Space do nothing (no letters in hour fields).
      if (!pending) fill()
    } else if ((e.key === 'Delete' || e.key === 'Backspace') && !pending && allSelected && hc > 0) {
      e.preventDefault()
      set(0)
    }
  }

  const mark = cellBookingMark(hc, p.bookedHc, p.weekState !== 'none')
  const tooltip = [p.note, bookedText(t, fmt, p.bookedHc, hc, mark, p.bookedDocs)]
    .filter(Boolean)
    .join(' · ')

  return (
    <div role="gridcell" className={p.className}>
      <Tooltip content={tooltip} disabled={!tooltip} describe={false}>
        <div ref={wrapRef} className={styles.wrap}>
          <HoursInput
            size="sm"
            trimZeros
            value={hc > 0 ? hc : null}
            maxHc={weekStart ? MAX_WEEK_HC : undefined}
            onCommit={(v) => set(v ?? 0)}
            onKeyDown={onKeyDown}
            onDoubleClick={fill}
            onContextMenu={(e) =>
              openMenu(e, [
                { label: t('timesheet.cell.fillRest'), shortcut: 'R', onSelect: fill },
                { label: t('common.clear'), disabled: hc === 0, onSelect: () => set(0) },
                ...(weekStart
                  ? []
                  : [
                      {
                        label: p.note ? t('timesheet.cell.editNote') : t('timesheet.cell.note'),
                        disabled: hc === 0,
                        onSelect: () => setNoteOpen(true)
                      }
                    ])
              ])
            }
            placeholder={
              p.remainingHc > 0
                ? t('timesheet.cell.rest', { hours: fmt.hours(p.remainingHc, { trimZeros: true }) })
                : undefined
            }
            aria-label={
              p.note
                ? t('timesheet.cell.withNote', { label: p.ariaLabel, note: p.note })
                : p.ariaLabel
            }
            data-cell={cellKey(pos)}
            className={styles.input}
          />
          {p.remainingHc > 0 && hc === 0 && <RestHint hc={p.remainingHc} />}
          {p.note && <span className={styles.noteMark} aria-hidden />}
          <CellBookingDot mark={mark} />
        </div>
      </Tooltip>
      {noteOpen && (
        <CellNotePopover
          anchor={wrapRef.current}
          date={date}
          projectId={projectId}
          note={p.note ?? ''}
          onClose={() => setNoteOpen(false)}
        />
      )}
    </div>
  )
}

export const HoursCell = memo(HoursCellImpl)
