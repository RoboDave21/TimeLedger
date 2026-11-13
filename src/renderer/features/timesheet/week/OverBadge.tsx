/**
 * More hours on projects than worked - the one thing the owner must never
 * book. A filled danger badge ("0.5 over", alert icon) that stands out from
 * everything else; nothing else on the timesheet uses this filled style.
 * Unassigned rest, in contrast, is shown muted and neutral.
 */
import { CircleAlert } from 'lucide-react'
import type { Hc } from '@shared/types'
import { formatHc } from '@shared/util'
import { Badge, cx, Tooltip } from '@renderer/ui'
import styles from './OverBadge.module.css'

export const OVER_TIP = 'More hours assigned than worked'

export function OverBadge({ hc, className }: { hc: Hc; className?: string }) {
  const text = `${formatHc(hc, { trimZeros: true })} over`
  return (
    <Tooltip content={OVER_TIP} describe={false}>
      <span className={cx(styles.wrap, className)} role="img" aria-label={`${text}: ${OVER_TIP}`}>
        <Badge tone="danger" solid icon={CircleAlert} className={styles.badge}>
          {text}
        </Badge>
      </span>
    </Tooltip>
  )
}
