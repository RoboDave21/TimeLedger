import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import type { Tone } from '../Badge/Badge'
import { cx } from '../internal/cx'
import styles from './StatTile.module.css'

export interface StatTileProps {
  label: ReactNode
  /** The big number. Pass a formatted string or a HoursValue. */
  value: ReactNode
  /** Small line below, e.g. "of 38.50 h target". */
  sub?: ReactNode
  /** Colours the value and the left accent bar; 'neutral' (default) stays quiet. */
  tone?: Tone
  icon?: LucideIcon
  className?: string
}

/** A KPI tile for summary rows ("Worked this month", "Flextime"). Use 3-5 side by side. */
export function StatTile({
  label,
  value,
  sub,
  tone = 'neutral',
  icon: Icon,
  className
}: StatTileProps) {
  return (
    <div className={cx(styles.tile, styles[tone], className)}>
      <div className={styles.label}>
        {Icon && <Icon size={14} aria-hidden />}
        {label}
      </div>
      <div className={styles.value}>{value}</div>
      {sub != null && <div className={styles.sub}>{sub}</div>}
    </div>
  )
}
