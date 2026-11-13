import { useT } from '@renderer/i18n'
import { cx } from '../internal/cx'
import styles from './Kbd.module.css'

export interface KbdProps {
  /** Shortcut text like "Ctrl+Z"; split at "+" into separate keys. */
  keys: string
  className?: string
}

/** Shows a keyboard shortcut as key caps ("Ctrl" "Z"; German keyboards: "Strg" "Z"). */
export function Kbd({ keys, className }: KbdProps) {
  const t = useT()
  const name = (k: string): string =>
    k === 'Ctrl' ? t('ui.keys.ctrl') : k === 'Shift' ? t('ui.keys.shift') : k
  const parts = keys.split('+')
  return (
    <span className={cx(styles.group, className)}>
      {parts.map((k, i) => (
        <kbd key={i} className={styles.key}>
          {name(k)}
        </kbd>
      ))}
    </span>
  )
}
