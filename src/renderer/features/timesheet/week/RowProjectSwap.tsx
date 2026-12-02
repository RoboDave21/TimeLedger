/**
 * The project name of a row is itself a field (owner's decision 9A,
 * 2026-11-26): calm at rest, a field frame and a small chevron on hover; a
 * click, Enter / F2 on the name, F2 in a cell of the row or the row menu's
 * "Change project..." open the same project search as "Add project". On top
 * it names the target chosen now, below the list what a pick moves (or adds
 * up). Picking moves the row's hours (state/rowSwap.ts); Escape closes it
 * unchanged and the focus goes back to the name or the cell. Used by week
 * rows (`scope` = segment start) and rows of the "Whole month" card (`scope`
 * = month key); the caller says what the note says and what a pick does.
 */
import { useMemo, useRef, useState, type ReactNode } from 'react'
import { ChevronDown } from 'lucide-react'
import { recentTargetKeys } from '@shared/stats'
import type { IsoDate } from '@shared/types'
import { ProjectPicker } from '@renderer/common'
import { getData } from '@renderer/data'
import { useT } from '@renderer/i18n'
import { Tooltip } from '@renderer/ui'
import type { CellPos } from '../logic/gridNav'
import { pickerRecentIds } from '../logic/weekRows'
import { focusCellSoon } from '../state/gridFocus'
import { closeRowSwap, NO_IDS, openRowSwap, useTimesheetUi } from '../state/timesheetUi'
import styles from './RowProjectSwap.module.css'

/** How far back "Recent" looks (days before the end of the week), as in Add project. */
const RECENT_LOOKBACK_DAYS = 365

export interface RowProjectSwapProps {
  /** The segment start of a week row, the month key of a row of the month card. */
  scope: string
  /** "Recent" looks back from here (the day after the week / month). */
  recentBefore: IsoDate
  /** The row's target key. */
  id: string
  /** "Plant Alpha · Design" (accessible name, tooltip). */
  name: string
  /** Name and receiver, for the tooltip. */
  title: ReactNode
  /** The rows of the week / month: marked with `inRowsNote` (picking one merges). */
  rowIds: readonly string[]
  /** "already in this week" / "already in this month". */
  inRowsNote: string
  /** The note below the search: what picking `to` (null: none highlighted) does. */
  footerFor: (to: string | null) => string
  /** A target was picked; `cell` is the cell F2 came from. */
  onPick: (to: string, cell?: CellPos) => void
  /** The visible label: colour dot, name, receiver. */
  children: ReactNode
}

export function RowProjectSwap(p: RowProjectSwapProps) {
  const { scope: start, id, recentBefore, footerFor } = p
  const t = useT()
  const open = useTimesheetUi((s) => s.rowSwap?.start === start && s.rowSwap.id === id)
  const [activeKey, setActiveKey] = useState<string | null>(null)
  const picked = useRef(false)
  // The cell F2 came from; kept past closing (the search closes before a pick is handled).
  const fromCell = useRef<CellPos | undefined>(undefined)

  // Worked out only while the search is open (nothing changes the data meanwhile).
  const recentIds = useMemo(() => {
    if (!open) return NO_IDS
    const recent = recentTargetKeys(getData(), recentBefore, RECENT_LOOKBACK_DAYS)
    return pickerRecentIds(recent, [id])
  }, [open, recentBefore, id])
  const to = activeKey && activeKey !== id ? activeKey : null
  const footer = open ? footerFor(to) : null

  const setOpen = (next: boolean): void => {
    if (next) return openRowSwap(start, id)
    const cell = useTimesheetUi.getState().rowSwap?.cell
    fromCell.current = cell
    closeRowSwap()
    picked.current = false
    // Closed without a pick (Escape, outside click): back to the cell F2 came from.
    window.setTimeout(() => {
      if (!picked.current && cell) focusCellSoon(cell)
    }, 0)
  }
  const select = (key: string): void => {
    picked.current = true
    p.onPick(key, fromCell.current)
  }

  return (
    <ProjectPicker
      open={open}
      onOpenChange={setOpen}
      onSelect={select}
      currentKey={id}
      recentIds={recentIds}
      hidePinned
      noteFor={(key) => (p.rowIds.includes(key) ? p.inRowsNote : undefined)}
      onActiveChange={setActiveKey}
      width={380}
      header={
        <>
          <b>{t('timesheet.swap.title')}</b> · {t('timesheet.swap.subtitle')}
        </>
      }
      footerNote={footer}
      trigger={(props) => (
        <Tooltip
          content={
            <>
              {p.title}
              <div className={styles.tipAction}>{t('timesheet.swap.tip')}</div>
            </>
          }
          shortcut="F2"
          describe={false}
        >
          <button
            {...props}
            type="button"
            className={styles.pick}
            aria-label={t('timesheet.swap.nameLabel', { name: p.name })}
            data-row-swap={`${start}|${id}`}
            onKeyDown={(e) => {
              if (e.key === 'F2') {
                e.preventDefault()
                openRowSwap(start, id)
              } else props.onKeyDown(e)
            }}
          >
            {p.children}
            <ChevronDown size={12} className={styles.chevron} aria-hidden />
          </button>
        </Tooltip>
      )}
    />
  )
}
