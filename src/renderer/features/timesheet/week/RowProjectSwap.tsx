/**
 * The project name of a week row is itself a field (owner's decision 9A,
 * 2026-11-26): calm at rest, a field frame and a small chevron on hover; a
 * click, Enter / F2 on the name, F2 in a cell of the row or the row menu's
 * "Change project..." open the same project search as "Add project". On top
 * it names the target chosen now, below the list what a pick moves (or adds
 * up). Picking moves the row's hours (state/rowSwap.ts); Escape closes it
 * unchanged and the focus goes back to the name or the cell.
 */
import { useMemo, useRef, useState, type ReactNode } from 'react'
import { ChevronDown } from 'lucide-react'
import { bookedIndex } from '@shared/booking'
import { addDays, type WeekSegment } from '@shared/calendar'
import { planRowSwap } from '@shared/projects'
import { recentTargetKeys } from '@shared/stats'
import { ProjectPicker } from '@renderer/common'
import { getData } from '@renderer/data'
import { useLanguage, useT } from '@renderer/i18n'
import { Tooltip } from '@renderer/ui'
import type { CellPos } from '../logic/gridNav'
import { swapFooter } from '../logic/rowSwapText'
import { pickerRecentIds } from '../logic/weekRows'
import { focusCellSoon } from '../state/gridFocus'
import { changeRowProject, rowTargetName } from '../state/rowSwap'
import { closeRowSwap, NO_IDS, openRowSwap, useTimesheetUi } from '../state/timesheetUi'
import styles from './RowProjectSwap.module.css'

/** How far back "Recent" looks (days before the end of the week), as in Add project. */
const RECENT_LOOKBACK_DAYS = 365

export interface RowProjectSwapProps {
  segment: WeekSegment
  /** The row's target key. */
  id: string
  /** "Plant Alpha · Design" (accessible name, tooltip). */
  name: string
  /** Name and receiver, for the tooltip. */
  title: ReactNode
  /** The week's rows: marked "already in this week" (picking one merges). */
  rowIds: readonly string[]
  /** The visible label: colour dot, name, receiver. */
  children: ReactNode
}

export function RowProjectSwap(p: RowProjectSwapProps) {
  const { segment, id } = p
  const start = segment.range.from
  const t = useT()
  const lang = useLanguage()
  const open = useTimesheetUi((s) => s.rowSwap?.start === start && s.rowSwap.id === id)
  const [activeKey, setActiveKey] = useState<string | null>(null)
  const picked = useRef(false)
  // The cell F2 came from; kept past closing (the search closes before a pick is handled).
  const fromCell = useRef<CellPos | undefined>(undefined)

  // Worked out only while the search is open (nothing changes the data meanwhile).
  const recentIds = useMemo(() => {
    if (!open) return NO_IDS
    const recent = recentTargetKeys(getData(), addDays(segment.range.to, 1), RECENT_LOOKBACK_DAYS)
    return pickerRecentIds(recent, [id])
  }, [open, segment, id])
  const footer = useMemo(() => {
    if (!open) return null
    const data = getData()
    const to = activeKey && activeKey !== id ? activeKey : null
    const plan = planRowSwap(data, segment, id, to, bookedIndex(data.bookings))
    const names = { from: rowTargetName(id), to: to ? rowTargetName(to) : null }
    return swapFooter(lang, plan, segment, names)
  }, [open, activeKey, segment, id, lang])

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
    void changeRowProject(segment, id, key, fromCell.current)
  }

  return (
    <ProjectPicker
      open={open}
      onOpenChange={setOpen}
      onSelect={select}
      currentKey={id}
      recentIds={recentIds}
      hidePinned
      noteFor={(key) => (p.rowIds.includes(key) ? t('timesheet.swap.inWeek') : undefined)}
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
