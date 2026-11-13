import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import { cx } from '../internal/cx'
import styles from './EmptyState.module.css'

export interface EmptyStateProps {
  icon?: LucideIcon
  title: ReactNode
  /** One or two sentences: why it is empty and what to do. */
  text?: ReactNode
  /** Usually one Button. */
  action?: ReactNode
  /** 'md' fills a view; 'sm' fits inside a card or popover. */
  size?: 'sm' | 'md'
  className?: string
}

/** Centred message for "nothing here yet" or "no results". Always say what the user can do. */
export function EmptyState({
  icon: Icon,
  title,
  text,
  action,
  size = 'md',
  className
}: EmptyStateProps) {
  return (
    <div className={cx(styles.root, styles[size], className)}>
      {Icon && (
        <span className={styles.icon}>
          <Icon size={size === 'sm' ? 20 : 28} strokeWidth={1.5} aria-hidden />
        </span>
      )}
      <div className={styles.title}>{title}</div>
      {text != null && <p className={styles.text}>{text}</p>}
      {action != null && <div className={styles.action}>{action}</div>}
    </div>
  )
}
