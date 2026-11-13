/** One clock interval in the day panel: start, end, kind, note, remove. */
import type { KeyboardEvent } from 'react'
import { X } from 'lucide-react'
import type { ClockMinutes, IntervalKind, TimeInterval } from '@shared/types'
import { ClockInput, IconButton, Select, TextInput } from '@renderer/ui'
import styles from './IntervalLine.module.css'

export const KIND_OPTIONS: { value: IntervalKind; label: string }[] = [
  { value: 'office', label: 'Office' },
  { value: 'homeoffice', label: 'Home office' },
  { value: 'paidAbsence', label: 'Paid absence' },
  { value: 'flextime', label: 'Flextime' }
]

export interface IntervalLineProps {
  index: number
  interval: TimeInterval
  problems: string[]
  onChange: (patch: Partial<TimeInterval>) => void
  onRemove: () => void
  /** Enter in the end field (after it committed). */
  onEndEnter?: () => void
  /** Marks the start field as the drawer's initial focus. */
  autoFocus?: boolean
}

export function IntervalLine({
  index,
  interval,
  problems,
  onChange,
  onRemove,
  onEndEnter,
  autoFocus
}: IntervalLineProps) {
  const n = index + 1
  const commitStart = (v: ClockMinutes | null): void => {
    if (v !== null) onChange({ start: v })
  }
  const onEndKey = (e: KeyboardEvent<HTMLInputElement>): void => {
    if (e.key === 'Enter' && onEndEnter) {
      e.preventDefault()
      onEndEnter()
    }
  }
  return (
    <div className={styles.line}>
      <div className={styles.fields}>
        <ClockInput
          size="sm"
          value={interval.start}
          allowEmpty={false}
          onCommit={commitStart}
          aria-label={`Interval ${n} start`}
          data-iv-start={index}
          data-autofocus={autoFocus ? '' : undefined}
          className={styles.clock}
        />
        <span className={styles.dash}>-</span>
        <ClockInput
          size="sm"
          value={interval.end}
          onCommit={(v) => onChange({ end: v })}
          onKeyDown={onEndKey}
          placeholder="open"
          aria-label={`Interval ${n} end`}
          invalid={problems.length > 0 && interval.end !== null}
          className={styles.clock}
        />
        <Select
          size="sm"
          value={interval.kind}
          onChange={(kind) => onChange({ kind })}
          options={KIND_OPTIONS}
          aria-label={`Interval ${n} kind`}
          className={styles.kind}
        />
        <TextInput
          size="sm"
          key={interval.note ?? ''}
          defaultValue={interval.note ?? ''}
          placeholder="Note"
          aria-label={`Interval ${n} note`}
          onBlur={(e) => {
            if (e.target.value.trim() !== (interval.note ?? '')) onChange({ note: e.target.value })
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') e.currentTarget.blur()
          }}
          className={styles.note}
        />
        <IconButton icon={X} size="sm" label={`Remove interval ${n}`} onClick={onRemove} />
      </div>
      {problems.length > 0 && <p className={styles.problem}>{problems.join(' · ')}</p>}
    </div>
  )
}
