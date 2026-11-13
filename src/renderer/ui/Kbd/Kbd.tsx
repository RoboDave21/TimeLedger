import { cx } from '../internal/cx'
import styles from './Kbd.module.css'

export interface KbdProps {
  /** Shortcut text like "Ctrl+Z"; split at "+" into separate keys. */
  keys: string
  className?: string
}

/** Shows a keyboard shortcut as key caps ("Ctrl" "Z"). */
export function Kbd({ keys, className }: KbdProps) {
  const parts = keys.split('+')
  return (
    <span className={cx(styles.group, className)}>
      {parts.map((k, i) => (
        <kbd key={i} className={styles.key}>
          {k}
        </kbd>
      ))}
    </span>
  )
}
