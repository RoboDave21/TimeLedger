import { useEffect, useId, useRef, type ReactNode } from 'react'
import { X } from 'lucide-react'
import { cx } from '../internal/cx'
import { focusInitial } from '../internal/focus'
import { Portal } from '../internal/Portal'
import { useFocusTrap } from '../internal/useFocusTrap'
import { useLayer } from '../internal/useLayer'
import styles from './Drawer.module.css'
import { useT } from '@renderer/i18n'

export interface DrawerProps {
  open: boolean
  onClose: () => void
  title: ReactNode
  /** Small text or controls under the title. */
  subtitle?: ReactNode
  footer?: ReactNode
  /** Width in px (default 400), or any CSS width such as `clamp(...)`. */
  width?: number | string
  /**
   * false (default): the page stays usable, no backdrop; Escape closes only
   * while focus is inside the drawer. true: dims the page and traps focus.
   */
  modal?: boolean
  className?: string
  children?: ReactNode
}

/**
 * A panel sliding in from the right for details and editing next to the list
 * it belongs to (e.g. project details while the project list stays visible).
 */
export function Drawer({
  open,
  onClose,
  title,
  subtitle,
  footer,
  width = 400,
  modal = false,
  className,
  children
}: DrawerProps) {
  const t = useT()
  const ref = useRef<HTMLDivElement>(null)
  const titleId = useId()
  useLayer(open && modal, { modal: true, ref, onEscape: onClose })
  useFocusTrap(ref, open && modal)

  // Non-modal: move focus in on open so keyboard users find it, but do not trap it.
  useEffect(() => {
    if (open && !modal && ref.current) focusInitial(ref.current)
  }, [open, modal])

  if (!open) return null
  const panel = (
    <div
      ref={ref}
      role="dialog"
      aria-modal={modal || undefined}
      aria-labelledby={titleId}
      tabIndex={-1}
      data-layer=""
      className={cx(styles.drawer, className)}
      style={{ width }}
      onKeyDown={(e) => {
        // Ignore keys from portalled children (a picker opened from here handles its own Escape).
        const fromInside = e.currentTarget.contains(e.target as Node)
        if (!modal && fromInside && e.key === 'Escape' && !e.defaultPrevented) {
          e.stopPropagation()
          onClose()
        }
      }}
    >
      <header className={styles.header}>
        <div className={styles.titles}>
          <h2 id={titleId} className={styles.title}>
            {title}
          </h2>
          {subtitle != null && <div className={styles.subtitle}>{subtitle}</div>}
        </div>
        <button
          type="button"
          className={styles.close}
          onClick={onClose}
          aria-label={t('ui.closePanel')}
        >
          <X size={16} aria-hidden />
        </button>
      </header>
      <div className={styles.body}>{children}</div>
      {footer != null && <footer className={styles.footer}>{footer}</footer>}
    </div>
  )
  return <Portal>{modal ? <div className={styles.backdrop}>{panel}</div> : panel}</Portal>
}
