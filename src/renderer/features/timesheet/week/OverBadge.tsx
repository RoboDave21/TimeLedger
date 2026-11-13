/**
 * More hours on projects than worked - the one thing the owner must never
 * book. A filled danger badge ("0.5 over", alert icon) that stands out from
 * everything else; nothing else on the timesheet uses this filled style.
 * Unassigned rest, in contrast, is shown muted and neutral.
 */
import { CircleAlert } from 'lucide-react'
import type { Hc } from '@shared/types'
import { useFormat, useT } from '@renderer/i18n'
import { Badge, cx, Tooltip } from '@renderer/ui'
import styles from './OverBadge.module.css'

export function OverBadge({ hc, className }: { hc: Hc; className?: string }) {
  const t = useT()
  const fmt = useFormat()
  const text = t('timesheet.over.badge', { hours: fmt.hours(hc, { trimZeros: true }) })
  const tip = t('timesheet.over.tip')
  return (
    <Tooltip content={tip} describe={false}>
      <span className={cx(styles.wrap, className)} role="img" aria-label={`${text}: ${tip}`}>
        <Badge tone="danger" solid icon={CircleAlert} className={styles.badge}>
          {text}
        </Badge>
      </span>
    </Tooltip>
  )
}
