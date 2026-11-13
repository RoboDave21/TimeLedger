import type { ReactNode } from 'react'
import { cx } from '../internal/cx'
import styles from './Divider.module.css'

export interface DividerProps {
  orientation?: 'horizontal' | 'vertical'
  /** Optional small caption in the middle of a horizontal divider. */
  label?: ReactNode
  /** Vertical space around a horizontal divider (default 'md' = 12 px). */
  spacing?: 'none' | 'sm' | 'md'
  className?: string
}

/** A hairline that separates groups. Vertical dividers sit between toolbar items. */
export function Divider({
  orientation = 'horizontal',
  label,
  spacing = 'md',
  className
}: DividerProps) {
  if (orientation === 'vertical') {
    return (
      <span
        role="separator"
        aria-orientation="vertical"
        className={cx(styles.vertical, className)}
      />
    )
  }
  return (
    <div role="separator" className={cx(styles.horizontal, styles[spacing], className)}>
      {label != null && <span className={styles.label}>{label}</span>}
    </div>
  )
}
