/**
 * The small quiet "SAP" mark: this day keeps the value taken from the SAP
 * time statement, and SAP credited differently from the rules. Muted,
 * outlined, tiny capitals - information, never a warning colour. Used in the
 * Timesheet day head (instead of the rule mark), the day panel's result and
 * the Check screen.
 */
import { useT } from '@renderer/i18n'
import { cx } from '@renderer/ui'
import styles from './SapDifference.module.css'

export interface SapMarkProps {
  className?: string
  /** Hidden from screen readers when the text next to it already says it. */
  decorative?: boolean
}

export function SapMark({ className, decorative = true }: SapMarkProps) {
  const t = useT()
  return (
    <span
      className={cx(styles.mark, className)}
      {...(decorative
        ? { 'aria-hidden': true }
        : { role: 'img', 'aria-label': t('sapDiff.markLabel') })}
    >
      {t('sapDiff.mark')}
    </span>
  )
}
