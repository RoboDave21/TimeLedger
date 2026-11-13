import { cx } from '../internal/cx'
import styles from './Spinner.module.css'

export interface SpinnerProps {
  size?: 'sm' | 'md' | 'lg'
  /** Accessible text; omit when the surrounding text already says what is loading. */
  label?: string
  className?: string
}

/** A small rotating ring for "working on it". Uses the current text colour. */
export function Spinner({ size = 'md', label, className }: SpinnerProps) {
  return (
    <span
      className={cx(styles.spinner, styles[size], className)}
      role={label ? 'status' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    />
  )
}
