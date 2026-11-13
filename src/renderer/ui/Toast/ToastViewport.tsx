import { useEffect, useRef, useState } from 'react'
import { CircleCheck, Info, OctagonX, X } from 'lucide-react'
import { cx } from '../internal/cx'
import { Portal } from '../internal/Portal'
import { dismissToast, useToastStore, type ToastItem } from './toast'
import styles from './Toast.module.css'
import { useT } from '@renderer/i18n'

const ICONS = { success: CircleCheck, error: OctagonX, info: Info }

/** Renders the toasts from `toast.*`. Mounted once by the app shell. */
export function ToastViewport() {
  const t = useT()
  const toasts = useToastStore((s) => s.toasts)
  return (
    <Portal>
      <div
        className={styles.viewport}
        data-layer=""
        aria-live="polite"
        role="region"
        aria-label={t('ui.notifications')}
      >
        {toasts.map((t) => (
          <Toast key={t.id} item={t} />
        ))}
      </div>
    </Portal>
  )
}

function Toast({ item }: { item: ToastItem }) {
  const t = useT()
  const [paused, setPaused] = useState(false)
  const remaining = useRef(item.duration)

  // Count down only while not hovered/focused, so the user can read and click.
  useEffect(() => {
    if (paused || item.duration === 0) return
    const started = Date.now()
    const timer = window.setTimeout(() => dismissToast(item.id), remaining.current)
    return () => {
      window.clearTimeout(timer)
      remaining.current -= Date.now() - started
    }
  }, [paused, item.id, item.duration])

  const Icon = ICONS[item.tone]
  return (
    <div
      className={cx(styles.toast, styles[item.tone])}
      role={item.tone === 'error' ? 'alert' : 'status'}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <Icon size={16} className={styles.icon} aria-hidden />
      <div className={styles.text}>{item.text}</div>
      {item.action && (
        <button
          type="button"
          className={styles.action}
          onClick={() => {
            dismissToast(item.id)
            item.action?.onClick()
          }}
        >
          {item.action.label}
        </button>
      )}
      <button
        type="button"
        className={styles.close}
        onClick={() => dismissToast(item.id)}
        aria-label={t('ui.dismissNotification')}
      >
        <X size={14} aria-hidden />
      </button>
    </div>
  )
}
