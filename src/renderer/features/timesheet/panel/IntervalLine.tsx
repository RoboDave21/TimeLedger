/** One clock interval in the day panel: start, end, kind (Office, Home office, Flextime off, Doctor's visit, ...), note, remove. */
import type { KeyboardEvent } from 'react'
import { X } from 'lucide-react'
import type { ClockMinutes, TimeInterval } from '@shared/types'
import { ClockInput, cx, IconButton, Select, TextInput } from '@renderer/ui'
import { useLanguage, useT } from '@renderer/i18n'
import { INTERVAL_KIND, intervalKindOptions, shownIntervalKind } from '../logic/dayKinds'
import { kindMark } from '../logic/kindTones'
import styles from './IntervalLine.module.css'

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
  const lang = useLanguage()
  // Every kind carries its colour mark (places of work: fill and edge, as in Insights' year squares).
  const kindOptions = intervalKindOptions(lang, interval.kind).map((o) => ({
    ...o,
    ...kindMark(INTERVAL_KIND[o.value])
  }))
  // Passive travel time (from imports) shows as "Business trip"; it stays stored until another kind is picked.
  const shownKind = shownIntervalKind(interval.kind)
  const t = useT()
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
          aria-label={t('day.times.start', { n })}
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
          placeholder={t('day.times.openEnd')}
          aria-label={t('day.times.end', { n })}
          invalid={problems.length > 0 && interval.end !== null}
          className={cx(styles.clock, styles.warnField)}
        />
        <Select
          size="sm"
          value={shownKind}
          onChange={(kind) => onChange({ kind })}
          options={kindOptions}
          aria-label={t('day.times.kind', { n })}
          // The field is narrow: a long name ("Zeitausgleich") is cut, the tooltip has it all.
          title={kindOptions.find((o) => o.value === shownKind)?.label}
          className={styles.kind}
        />
        <TextInput
          size="sm"
          key={interval.note ?? ''}
          defaultValue={interval.note ?? ''}
          placeholder={t('day.times.notePlaceholder')}
          aria-label={t('day.times.note', { n })}
          onBlur={(e) => {
            if (e.target.value.trim() !== (interval.note ?? '')) onChange({ note: e.target.value })
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') e.currentTarget.blur()
          }}
          className={styles.note}
        />
        <IconButton icon={X} size="sm" label={t('day.times.remove', { n })} onClick={onRemove} />
      </div>
      {problems.length > 0 && <p className={styles.problem}>{problems.join(' · ')}</p>}
    </div>
  )
}
