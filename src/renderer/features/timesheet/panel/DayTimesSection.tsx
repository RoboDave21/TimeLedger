/**
 * "Times" in the day panel: the clock intervals of the day, add / remove,
 * copy from the previous working day. Handlers read the latest stored entry
 * (getData) because an Enter in the end field commits and adds in one go.
 */
import { useLayoutEffect, useRef, useState } from 'react'
import { Copy, Plus } from 'lucide-react'
import { formatDateShort } from '@shared/calendar'
import type { DayEntry, IsoDate, TimeInterval } from '@shared/types'
import { entryOf, errorMessage, getData, setIntervals } from '@renderer/data'
import { Button, toast } from '@renderer/ui'
import { intervalProblems, newInterval, previousDayWithTimes } from '../logic/intervals'
import { IntervalLine } from './IntervalLine'
import styles from './DayPanel.module.css'

export interface DayTimesSectionProps {
  date: IsoDate
  entry: DayEntry | undefined
  /** Focus the first start field (or "Add interval") when the panel opens. */
  autoFocus: boolean
}

export function DayTimesSection({ date, entry, autoFocus }: DayTimesSectionProps) {
  const intervals = entry?.intervals ?? []
  const problems = intervalProblems(intervals)
  const [error, setError] = useState<string | null>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const focusLine = useRef<number | null>(autoFocus ? 0 : null)
  const addRef = useRef<HTMLButtonElement>(null)

  useLayoutEffect(() => {
    const index = focusLine.current
    if (index === null) return
    focusLine.current = null
    const input = listRef.current?.querySelector<HTMLInputElement>(`[data-iv-start="${index}"]`)
    if (input) input.focus()
    else if (index === 0) addRef.current?.focus()
  })

  const current = (): TimeInterval[] => entryOf(getData().days, date)?.intervals ?? []

  const save = (next: TimeInterval[]): boolean => {
    try {
      setIntervals(date, next)
      setError(null)
      return true
    } catch (err) {
      setError(errorMessage(err))
      return false
    }
  }

  const change = (index: number, patch: Partial<TimeInterval>): void => {
    save(current().map((iv, i) => (i === index ? { ...iv, ...patch } : iv)))
  }

  const add = (): void => {
    const list = current()
    focusLine.current = list.length
    if (!save([...list, newInterval(list)])) focusLine.current = null
  }

  const copyPrevious = (): void => {
    const prev = previousDayWithTimes(date, (d) => entryOf(getData().days, d))
    if (!prev) {
      toast.info('No earlier day with times in the last month')
      return
    }
    if (save(prev.intervals)) toast.success(`Copied the times of ${formatDateShort(prev.date)}`)
  }

  return (
    <section className={styles.section}>
      <h4 className={styles.sectionTitle}>Times</h4>
      <div ref={listRef} className={styles.section}>
        {intervals.map((iv, i) => (
          <IntervalLine
            key={i}
            index={i}
            interval={iv}
            problems={problems[i]}
            onChange={(patch) => change(i, patch)}
            onRemove={() => save(current().filter((_, j) => j !== i))}
            onEndEnter={i === intervals.length - 1 ? add : undefined}
            autoFocus={autoFocus && i === 0}
          />
        ))}
        {intervals.length === 0 && <p className={styles.hint}>No times recorded.</p>}
      </div>
      {error && <p className={styles.error}>{error}</p>}
      <div className={styles.sectionActions}>
        <Button
          ref={addRef}
          size="sm"
          icon={Plus}
          onClick={add}
          data-autofocus={autoFocus && intervals.length === 0 ? '' : undefined}
        >
          Add interval
        </Button>
        <Button size="sm" variant="ghost" icon={Copy} onClick={copyPrevious}>
          Copy times from previous working day
        </Button>
      </div>
    </section>
  )
}
