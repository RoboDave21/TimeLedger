/** One end of the frame time: a "Limit" switch and the clock time (off = no limit, field disabled). */
import { useId } from 'react'
import type { ClockMinutes } from '@shared/types'
import { useT } from '@renderer/i18n'
import { ClockInput, Switch } from '@renderer/ui'
import styles from '../../parts/settings.module.css'

export interface FrameFieldProps {
  label: string
  hint: string
  value: ClockMinutes | null
  /** Used when the limit is switched on again. */
  fallback: ClockMinutes
  invalid: boolean
  onChange: (value: ClockMinutes | null) => void
}

export function FrameField({ label, hint, value, fallback, invalid, onChange }: FrameFieldProps) {
  const t = useT()
  const id = useId()
  const on = value !== null
  return (
    <div className={styles.stack}>
      <label htmlFor={id} className={styles.label}>
        {label}
      </label>
      <div className={styles.inlineRow}>
        <ClockInput
          explainRefusal
          id={id}
          className={styles.clock}
          value={value}
          disabled={!on}
          allowEmpty={false}
          invalid={invalid}
          placeholder={on ? undefined : t('settings.timeRules.noLimit')}
          aria-describedby={`${id}-hint`}
          onCommit={(v) => v !== null && onChange(v)}
        />
        <Switch
          size="sm"
          checked={on}
          label={t('settings.timeRules.limitOn')}
          onChange={(checked) => onChange(checked ? fallback : null)}
        />
      </div>
      <span id={`${id}-hint`} className={styles.subtle}>
        {hint}
      </span>
    </div>
  )
}
