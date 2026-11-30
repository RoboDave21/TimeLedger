import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import { cx } from '../internal/cx'
import styles from './Badge.module.css'

/** Semantic tones; meanings are fixed app-wide (see docs/DESIGN.md). */
export type Tone = 'neutral' | 'accent' | 'success' | 'warning' | 'danger' | 'info' | 'flextime' | 'vacation'

export interface BadgeProps {
  tone?: Tone
  icon?: LucideIcon
  /** Solid fill for strong emphasis (counts); default is the soft tinted style. */
  solid?: boolean
  className?: string
  title?: string
  children: ReactNode
}

/** Small status label ("Booked", "Archived", "3"). Not clickable - use Button for actions. */
export function Badge({
  tone = 'neutral',
  icon: Icon,
  solid,
  className,
  title,
  children
}: BadgeProps) {
  return (
    <span
      className={cx(styles.badge, styles[tone], solid && styles.solid, className)}
      title={title}
    >
      {Icon && <Icon size={12} aria-hidden />}
      {children}
    </span>
  )
}
