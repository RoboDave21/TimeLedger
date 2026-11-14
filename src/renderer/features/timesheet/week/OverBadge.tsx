/**
 * More hours on projects than worked - the one thing the owner must never
 * book. A filled danger badge ("0.5 over", alert icon) that stands out from
 * everything else; nothing else on the timesheet uses this filled style.
 * Unassigned rest, in contrast, is shown muted and neutral. In a narrow
 * column it wraps only between the number and the words ("9.73" / "zu viel").
 */
import { CircleAlert } from 'lucide-react'
import type { Hc } from '@shared/types'
import { useFormat, useT } from '@renderer/i18n'
import { Badge, cx, Tooltip } from '@renderer/ui'
import styles from './OverBadge.module.css'

export function OverBadge({ hc, className }: { hc: Hc; className?: string }) {
  const t = useT()
  const fmt = useFormat()
  const hours = fmt.hours(hc, { trimZeros: true })
  const text = t('timesheet.over.badge', { hours })
  const tip = t('timesheet.over.tip')
  // Split around the number so each part stays in one piece; only the space between may wrap.
  const at = Math.max(0, text.indexOf(hours))
  const before = text.slice(0, at).trim()
  const after = text.slice(at + hours.length).trim()
  return (
    <Tooltip content={tip} describe={false}>
      <span className={cx(styles.wrap, className)} role="img" aria-label={`${text}: ${tip}`}>
        <Badge tone="danger" solid icon={CircleAlert} className={styles.badge}>
          <span>
            {before && <span className={styles.part}>{before}</span>}
            {before && ' '}
            <span className={styles.part}>{hours}</span>
            {after && ' '}
            {after && <span className={styles.part}>{after}</span>}
          </span>
        </Badge>
      </span>
    </Tooltip>
  )
}
