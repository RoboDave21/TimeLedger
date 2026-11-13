import type { ReactNode } from 'react'
import { CircleCheck, Info, OctagonX, TriangleExclamationPoint, X } from 'lucide-react'
import { cx } from '../internal/cx'
import styles from './Banner.module.css'
import { useT } from '@renderer/i18n'

export type BannerTone = 'info' | 'warning' | 'danger' | 'success'

export interface BannerProps {
  tone?: BannerTone
  title?: ReactNode
  children?: ReactNode
  /** One small action, usually `<Button size="sm">`. */
  action?: ReactNode
  /** Shows a close button. */
  onDismiss?: () => void
  className?: string
}

const ICONS = {
  info: Info,
  warning: TriangleExclamationPoint,
  danger: OctagonX,
  success: CircleCheck
}

/**
 * Inline message in the page flow (e.g. "3 files could not be read"). Stays until
 * the cause is fixed or dismissed. For short-lived feedback after an action use a toast.
 */
export function Banner({
  tone = 'info',
  title,
  children,
  action,
  onDismiss,
  className
}: BannerProps) {
  const t = useT()
  const Icon = ICONS[tone]
  return (
    <div
      role={tone === 'danger' || tone === 'warning' ? 'alert' : 'status'}
      className={cx(styles.banner, styles[tone], className)}
    >
      <Icon size={16} className={styles.icon} aria-hidden />
      <div className={styles.body}>
        {title != null && <div className={styles.title}>{title}</div>}
        {children != null && <div className={styles.text}>{children}</div>}
      </div>
      {action != null && <div className={styles.action}>{action}</div>}
      {onDismiss && (
        <button
          type="button"
          className={styles.close}
          onClick={onDismiss}
          aria-label={t('ui.dismiss')}
        >
          <X size={14} aria-hidden />
        </button>
      )}
    </div>
  )
}
