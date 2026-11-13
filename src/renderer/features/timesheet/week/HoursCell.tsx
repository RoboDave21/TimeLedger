/**
 * One editable hour cell (project x day). Keyboard: Enter/arrows/Tab move
 * (also into the next expanded week), R / Space / double-click fill the rest of
 * the day, Delete on the selected value clears it, Escape reverts. Right-click
 * offers Fill the rest, Clear and Note. A focused empty cell shows "Rest 0.8"
 * and a small R key hint, so the shortcut can be discovered.
 * See docs/features/timesheet.md.
 */
import { memo, useRef, useState, type KeyboardEvent } from 'react'
import type { Hc, IsoDate } from '@shared/types'
import { formatHc } from '@shared/util'
import { fillRemaining, setAllocation } from '@renderer/data'
import { HoursInput, toast, Tooltip, cx } from '@renderer/ui'
import { cellKey, type GridMove } from '../logic/gridNav'
import { moveFocus } from '../state/gridFocus'
import { useTimesheetMenu } from '../state/TimesheetMenuProvider'
import { CellNotePopover } from './CellNotePopover'
import styles from './HoursCell.module.css'

export interface HoursCellProps {
  date: IsoDate
  projectId: string
  /** Hours of the project on this day (0 = none). */
  hc: Hc
  note?: string
  /** Hours booked in SAP for this cell (0 = not booked). */
  bookedHc: Hc
  /** Unassigned hours of the day ("Rest 0.8" placeholder when the cell is empty). */
  remainingHc: Hc
  /** "Plant Alpha, Tuesday 10 November, hours" */
  ariaLabel: string
  /** Column classes (today, weekend, ...). */
  className: string
}

const NAV_KEYS: Record<string, GridMove> = { ArrowUp: 'up', ArrowDown: 'down' }

const hours = (hc: Hc) => formatHc(hc, { trimZeros: true })

function bookedText(bookedHc: Hc, hc: Hc): string | null {
  if (bookedHc === 0) return null
  if (bookedHc === hc) return `Booked ${hours(bookedHc)} h`
  return `Booked ${hours(bookedHc)} h, now ${hours(hc)} h`
}

function HoursCellImpl(p: HoursCellProps) {
  const { date, projectId, hc } = p
  const openMenu = useTimesheetMenu()
  const wrapRef = useRef<HTMLDivElement>(null)
  const [noteOpen, setNoteOpen] = useState(false)
  const pos = { date, projectId }

  const fill = (): void => {
    if (fillRemaining(date, projectId) === 0) toast.info('Nothing left to assign on this day')
  }

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>): void => {
    if (e.ctrlKey || e.altKey || e.metaKey) return
    const el = e.currentTarget
    const pending = el.dataset.pending === 'true'
    const start = el.selectionStart ?? 0
    const end = el.selectionEnd ?? 0
    const allSelected = start === 0 && end === el.value.length
    const nav = NAV_KEYS[e.key]
    if (nav) {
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
      setAllocation(date, projectId, 0)
    }
  }

  const tooltip = [p.note, bookedText(p.bookedHc, hc)].filter(Boolean).join(' · ')
  const bookedChanged = p.bookedHc > 0 && p.bookedHc !== hc

  return (
    <div role="gridcell" className={p.className}>
      <Tooltip content={tooltip} disabled={!tooltip} describe={false}>
        <div ref={wrapRef} className={styles.wrap}>
          <HoursInput
            size="sm"
            trimZeros
            value={hc > 0 ? hc : null}
            onCommit={(v) => setAllocation(date, projectId, v ?? 0)}
            onKeyDown={onKeyDown}
            onDoubleClick={fill}
            onContextMenu={(e) =>
              openMenu(e, [
                { label: 'Fill the rest', shortcut: 'R', onSelect: fill },
                {
                  label: 'Clear',
                  disabled: hc === 0,
                  onSelect: () => setAllocation(date, projectId, 0)
                },
                {
                  label: p.note ? 'Edit note...' : 'Note...',
                  disabled: hc === 0,
                  onSelect: () => setNoteOpen(true)
                }
              ])
            }
            placeholder={p.remainingHc > 0 ? `Rest ${hours(p.remainingHc)}` : undefined}
            aria-label={p.note ? `${p.ariaLabel}, note: ${p.note}` : p.ariaLabel}
            data-cell={cellKey(pos)}
            className={styles.input}
          />
          {p.remainingHc > 0 && hc === 0 && (
            <kbd className={styles.keyHint} aria-hidden>
              R
            </kbd>
          )}
          {p.note && <span className={styles.noteMark} aria-hidden />}
          {p.bookedHc > 0 && (
            <span
              className={cx(styles.bookedMark, bookedChanged && styles.bookedChanged)}
              aria-hidden
            />
          )}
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
