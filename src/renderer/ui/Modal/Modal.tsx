import { useId, useRef, type ReactNode } from 'react'
import { X } from 'lucide-react'
import { cx } from '../internal/cx'
import { Portal } from '../internal/Portal'
import { useFocusTrap } from '../internal/useFocusTrap'
import { useLayer } from '../internal/useLayer'
import styles from './Modal.module.css'
import { useT } from '@renderer/i18n'

export interface ModalProps {
  open: boolean
  /** Called by Escape and the close button. The backdrop does not close (protects typed input). */
  onClose: () => void
  title: ReactNode
  /** Short text under the title. */
  description?: ReactNode
  /** Buttons, right-aligned. Put the primary action last. */
  footer?: ReactNode
  /** sm 400 px, md 560 px (default), lg 800 px. */
  size?: 'sm' | 'md' | 'lg'
  /** Hide the X button (e.g. a forced choice). Escape still calls onClose. */
  hideClose?: boolean
  className?: string
  children?: ReactNode
}

/**
 * A centred dialog that blocks the app until closed. Traps focus, focuses the
 * element marked `data-autofocus` (or the first field), and gives focus back
 * on close. For yes/no questions use `confirm()`; for side panels where the
 * page should stay usable use Drawer.
 */
export function Modal({
  open,
  onClose,
  title,
  description,
  footer,
  size = 'md',
  hideClose,
  className,
  children
}: ModalProps) {
  const t = useT()
  const ref = useRef<HTMLDivElement>(null)
  const titleId = useId()
  const descId = useId()
  useLayer(open, { modal: true, ref, onEscape: onClose })
  useFocusTrap(ref, open)
  if (!open) return null
  return (
    <Portal>
      <div className={styles.backdrop} data-layer="">
        <div
          ref={ref}
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          aria-describedby={description ? descId : undefined}
          tabIndex={-1}
          className={cx(styles.dialog, styles[size], className)}
        >
          <header className={styles.header}>
            <div className={styles.titles}>
              <h2 id={titleId} className={styles.title}>
                {title}
              </h2>
              {description != null && (
                <p id={descId} className={styles.description}>
                  {description}
                </p>
              )}
            </div>
            {!hideClose && (
              <button
                type="button"
                className={styles.close}
                onClick={onClose}
                aria-label={t('common.close')}
              >
                <X size={16} aria-hidden />
              </button>
            )}
          </header>
          {children != null && <div className={styles.body}>{children}</div>}
          {footer != null && <footer className={styles.footer}>{footer}</footer>}
        </div>
      </div>
    </Portal>
  )
}
