import { useId, type ReactNode } from 'react'
import { cx } from '../internal/cx'
import styles from './Switch.module.css'

export interface SwitchProps {
  checked: boolean
  onChange: (checked: boolean) => void
  /** Visible label to the right. Without it, pass `aria-label`. */
  label?: ReactNode
  'aria-label'?: string
  disabled?: boolean
  size?: 'sm' | 'md'
  className?: string
}

/** On/off toggle for settings that take effect immediately (no Save button). */
export function Switch({
  checked,
  onChange,
  label,
  disabled,
  size = 'md',
  className,
  ...aria
}: SwitchProps) {
  const id = useId()
  return (
    <span className={cx(styles.root, disabled && styles.disabled, className)}>
      <button
        type="button"
        role="switch"
        id={id}
        aria-checked={checked}
        aria-label={aria['aria-label']}
        disabled={disabled}
        className={cx(styles.track, styles[size], checked && styles.on)}
        onClick={() => onChange(!checked)}
      >
        <span className={styles.thumb} />
      </button>
      {label != null && (
        <label htmlFor={id} className={styles.label}>
          {label}
        </label>
      )}
    </span>
  )
}
