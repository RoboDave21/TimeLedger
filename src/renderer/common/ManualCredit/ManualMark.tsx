/**
 * The small quiet pencil mark: on this day the owner credited time the rules
 * took ("Credited by you"). Built like the "SAP" mark (outlined, muted, no
 * fill, never a warning colour). Used in the Timesheet day head (instead of
 * the rule mark), the day panel's result and notes, and the month's lists.
 */
import { Pencil } from 'lucide-react'
import { useT } from '@renderer/i18n'
import { cx } from '@renderer/ui'
import styles from '../SapDifference/SapDifference.module.css'
import own from './ManualCredit.module.css'

export interface ManualMarkProps {
  className?: string
  /** Hidden from screen readers when the text next to it already says it. */
  decorative?: boolean
}

export function ManualMark({ className, decorative = true }: ManualMarkProps) {
  const t = useT()
  return (
    <span
      className={cx(styles.mark, own.mark, className)}
      {...(decorative
        ? { 'aria-hidden': true }
        : { role: 'img', 'aria-label': t('manualCredit.markLabel') })}
    >
      <Pencil size={9} strokeWidth={2.2} />
    </span>
  )
}
