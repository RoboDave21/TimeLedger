/**
 * Small quiet badges for what a day is besides a plain office day: "Home
 * office", "Vacation", "Sick", "Flextime off", "Doctor's visit" (several if
 * they apply). Names come from logic/dayKinds.ts, colours from
 * logic/kindTones.ts: training grey, home office a quiet blue, a business
 * trip apricot, time away in the colour of the account that pays it - the
 * same colour as a whole day of that kind. `KindBadge` is one such badge with its own text
 * ("2 days vacation" in a collapsed week).
 *
 * In a column too narrow for its name a badge shows its compact form instead:
 * the kind's icon, plus a count where it has one ("2" days) - KindFit.tsx.
 */
import { useLanguage } from '@renderer/i18n'
import { cx } from '@renderer/ui'
import { dayKindLabel, type DayKind } from '../logic/dayKinds'
import { KindFit } from './KindFit'
import { kindClass } from './kindTone'
import styles from './DayKindBadges.module.css'

export interface KindBadgeProps {
  kind: DayKind
  /** The full text ("Home office", "2 days vacation"). */
  children: string
  /** Text after the icon in the compact form, e.g. the count "2". */
  compact?: string
}

export function KindBadge({ kind, children, compact }: KindBadgeProps) {
  return (
    <KindFit
      kind={kind}
      text={children}
      compact={compact}
      className={cx(styles.badge, kindClass(kind))}
    />
  )
}

export interface DayKindBadgesProps {
  kinds: readonly DayKind[]
  className?: string
}

export function DayKindBadges({ kinds, className }: DayKindBadgesProps) {
  const lang = useLanguage()
  if (kinds.length === 0) return null
  return (
    <span className={cx(styles.list, className)}>
      {kinds.map((k) => (
        <KindBadge key={k} kind={k}>
          {dayKindLabel(lang, k)}
        </KindBadge>
      ))}
    </span>
  )
}
