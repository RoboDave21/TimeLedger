import { cloneElement, useId, type ReactElement, type ReactNode } from 'react'
import { cx } from '../internal/cx'
import styles from './Field.module.css'
import { useT } from '@renderer/i18n'

interface ControlProps {
  id?: string
  'aria-describedby'?: string
  'aria-invalid'?: boolean | 'true' | 'false'
  invalid?: boolean
}

export interface FieldProps {
  label: ReactNode
  /** Help text below the control. Hidden while an error is shown. */
  hint?: ReactNode
  /** Error text; also marks the control invalid. */
  error?: ReactNode
  /** Adds a quiet "optional" marker (most fields are required, so mark the exceptions). */
  optional?: boolean
  /** Label left of the control instead of above (for compact settings rows). */
  inline?: boolean
  className?: string
  /** Exactly one control (TextInput, Select, HoursInput, ...). Gets id and aria wiring. */
  children: ReactElement<ControlProps>
}

/** Label + control + hint/error, with the accessibility wiring done for you. */
export function Field({ label, hint, error, optional, inline, className, children }: FieldProps) {
  const t = useT()
  const autoId = useId()
  const id = children.props.id ?? autoId
  const msgId = `${id}-msg`
  const message = error ?? hint
  const control = cloneElement(children, {
    id,
    'aria-describedby': message ? msgId : children.props['aria-describedby'],
    ...(error ? { invalid: true } : {})
  })
  return (
    <div className={cx(styles.field, inline && styles.inline, className)}>
      <label htmlFor={id} className={styles.label}>
        {label}
        {optional && <span className={styles.optional}>{t('common.optional')}</span>}
      </label>
      <div className={styles.control}>
        {control}
        {message && (
          <div id={msgId} className={cx(styles.message, error ? styles.error : undefined)}>
            {message}
          </div>
        )}
      </div>
    </div>
  )
}
