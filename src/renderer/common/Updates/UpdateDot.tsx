/**
 * The small dot on Settings (sidebar) and on "Updates" (Settings list) while an
 * update waits for its restart. Decoration only: the text says it in words.
 */
import { updateIsReady } from '@shared/updates'
import { useUpdateState } from '@renderer/data'
import { cx } from '@renderer/ui'
import styles from './UpdateDot.module.css'

export function UpdateDot({ className }: { className?: string }) {
  const ready = updateIsReady(useUpdateState())
  return ready ? <span className={cx(styles.dot, className)} aria-hidden /> : null
}
