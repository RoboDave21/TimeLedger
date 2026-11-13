/**
 * The editable week total of a project row: typing a total spreads it over
 * the days with free hours (applyWeekTotal), clearing it clears the row.
 * Enter / arrow up and down move between the totals of the week.
 */
import { useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react'
import type { Hc, IsoDate } from '@shared/types'
import { HoursInput } from '@renderer/ui'
import styles from './HoursCell.module.css'

/** A week total may be larger than a day (7 x 24 h). */
const MAX_WEEK_HC: Hc = 7 * 2400

export interface WeekTotalCellProps {
  monday: IsoDate
  projectId: string
  name: string
  totalHc: Hc
  onCommit: (hc: Hc) => void
}

function moveTotal(from: HTMLInputElement, monday: IsoDate, step: 1 | -1): void {
  const all = [...document.querySelectorAll<HTMLInputElement>(`input[data-total^="${monday}|"]`)]
  all[all.indexOf(from) + step]?.focus()
}

export function WeekTotalCell({ monday, projectId, name, totalHc, onCommit }: WeekTotalCellProps) {
  // The total that results can differ from what was typed (not enough free
  // hours). A fresh input after each commit shows the real total instead of
  // the typed text (which would otherwise count as unsaved and be re-applied).
  const [version, setVersion] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const refocus = useRef(false)

  useLayoutEffect(() => {
    if (!refocus.current) return
    refocus.current = false
    // Only when the focus was lost by the remount (not moved on by Enter / Tab).
    const active = document.activeElement
    if (!active || active === document.body) inputRef.current?.focus()
  }, [version])

  const commit = (v: Hc | null): void => {
    refocus.current = document.activeElement === inputRef.current
    onCommit(v ?? 0)
    setVersion((n) => n + 1)
  }

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>): void => {
    if (e.ctrlKey || e.altKey || e.metaKey) return
    if (e.key === 'Enter' || e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      const up = e.key === 'ArrowUp' || (e.key === 'Enter' && e.shiftKey)
      moveTotal(e.currentTarget, monday, up ? -1 : 1)
    }
  }

  return (
    <div className={styles.totalWrap}>
      <HoursInput
        key={version}
        ref={inputRef}
        size="sm"
        trimZeros
        maxHc={MAX_WEEK_HC}
        value={totalHc > 0 ? totalHc : null}
        onCommit={commit}
        onKeyDown={onKeyDown}
        aria-label={`${name}, week total - type a total to spread it over the days`}
        title="Type a total to spread it over the days with free hours"
        data-total={`${monday}|${projectId}`}
        className={styles.totalInput}
      />
    </div>
  )
}
