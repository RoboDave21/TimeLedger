import type { HTMLAttributes, ReactNode } from 'react'
import { cx } from '../internal/cx'
import styles from './Card.module.css'

export interface CardProps extends Omit<HTMLAttributes<HTMLElement>, 'title'> {
  /** Optional header title (rendered as h3). */
  title?: ReactNode
  /** Small muted text next to/below the title. */
  subtitle?: ReactNode
  /** Controls on the right side of the header. */
  actions?: ReactNode
  /** Inner padding: 'md' (default), 'sm', or 'none' (for tables that touch the edges). */
  padding?: 'none' | 'sm' | 'md'
  children?: ReactNode
}

/** A white surface with a hairline border that groups related content. Don't nest cards. */
export function Card({
  title,
  subtitle,
  actions,
  padding = 'md',
  className,
  children,
  ...rest
}: CardProps) {
  const hasHeader = title != null || actions != null
  return (
    <section className={cx(styles.card, className)} {...rest}>
      {hasHeader && (
        <header className={styles.header}>
          <div className={styles.titles}>
            {title != null && <h3 className={styles.title}>{title}</h3>}
            {subtitle != null && <div className={styles.subtitle}>{subtitle}</div>}
          </div>
          {actions != null && <div className={styles.actions}>{actions}</div>}
        </header>
      )}
      <div className={cx(styles.body, styles[`pad-${padding}`])}>{children}</div>
    </section>
  )
}
