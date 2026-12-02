/**
 * A kind's name that turns into its compact form when the column is too
 * narrow (round AA3): the kind's icon (kindIcons.ts), plus a count where there
 * is one ("2" days). Used by the day badges ("Homeoffice") and the name of a
 * whole day off ("Zeitausgleich") in the day and week heads of the week card
 * and the "Whole month" card alike. The switch is CSS only: the line around it
 * is a size container (`kindFit.box`), see KindFit.module.css. The full name
 * stays for screen readers; the day's or week's tooltip names it too.
 */
import { cx } from '@renderer/ui'
import type { DayKind } from '../logic/dayKinds'
import { KIND_ICONS } from './kindIcons'
import styles from './KindFit.module.css'

export interface KindFitProps {
  kind: DayKind
  text: string
  /** Text after the icon in the compact form, e.g. a count. */
  compact?: string
  iconSize?: number
  className?: string
}

export function KindFit({ kind, text, compact, iconSize = 11, className }: KindFitProps) {
  const Icon = KIND_ICONS[kind]
  return (
    <span className={cx(className, fitClass(text))}>
      <span className={styles.full}>{text}</span>
      <span className={styles.compact}>
        <Icon size={iconSize} strokeWidth={2.25} aria-hidden />
        {compact && <span aria-hidden>{compact}</span>}
        <span className="sr-only">{text}</span>
      </span>
    </span>
  )
}

/** Which width the name needs, by its length (the groups of KindFit.module.css). */
function fitClass(text: string): string {
  const n = text.length
  if (n <= 6) return styles.fit6
  if (n <= 10) return styles.fit10
  if (n <= 13) return styles.fit13
  if (n <= 15) return styles.fit15
  return styles.fitLong
}
