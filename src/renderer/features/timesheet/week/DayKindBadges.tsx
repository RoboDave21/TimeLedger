/**
 * Small quiet badges for what a day is besides a plain office day: "Home
 * office", "Vacation", "Sick", "Flextime off", "Doctor's visit" (several if
 * they apply). Names and tones come from logic/dayKinds.ts.
 */
import { Badge, cx } from '@renderer/ui'
import { DAY_KIND_LABELS, DAY_KIND_TONES, type DayKind } from '../logic/dayKinds'
import styles from './DayKindBadges.module.css'

export interface DayKindBadgesProps {
  kinds: readonly DayKind[]
  className?: string
}

export function DayKindBadges({ kinds, className }: DayKindBadgesProps) {
  if (kinds.length === 0) return null
  return (
    <span className={cx(styles.list, className)}>
      {kinds.map((k) => (
        <Badge key={k} tone={DAY_KIND_TONES[k]} className={styles.badge}>
          {DAY_KIND_LABELS[k]}
        </Badge>
      ))}
    </span>
  )
}
