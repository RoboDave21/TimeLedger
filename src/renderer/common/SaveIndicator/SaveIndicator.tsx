import { Check, CloudAlert, RotateCw } from 'lucide-react'
import { flushNow, useSaveState } from '@renderer/data'
import { Button, Spinner, Tooltip, cx } from '@renderer/ui'
import styles from './SaveIndicator.module.css'

export interface SaveIndicatorProps {
  /** Icon only, text as tooltip (collapsed sidebar). */
  compact?: boolean
  className?: string
}

const TEXT = {
  saved: 'All changes saved',
  busy: 'Saving...',
  error: 'Not saved - the last save failed'
}

/**
 * Quiet save status: "Saved" (normal), "Saving..." (briefly after each edit),
 * or a red "Not saved" with Retry when writing the files failed.
 */
export function SaveIndicator({ compact, className }: SaveIndicatorProps) {
  const state = useSaveState()
  const kind = state === 'error' ? 'error' : state === 'saved' ? 'saved' : 'busy'
  const icon =
    kind === 'saved' ? (
      <Check size={14} aria-hidden />
    ) : kind === 'busy' ? (
      <Spinner size="sm" />
    ) : (
      <CloudAlert size={14} aria-hidden />
    )
  const label = kind === 'saved' ? 'Saved' : kind === 'busy' ? 'Saving...' : 'Not saved'

  return (
    <div className={cx(styles.root, styles[kind], className)} role="status" aria-live="polite">
      {compact ? (
        <Tooltip content={TEXT[kind]} placement="right">
          <span className={styles.icon} tabIndex={0} aria-label={TEXT[kind]}>
            {icon}
          </span>
        </Tooltip>
      ) : (
        <>
          <span className={styles.icon}>{icon}</span>
          <span className={styles.label} title={TEXT[kind]}>
            {label}
          </span>
        </>
      )}
      {kind === 'error' && (
        <Button
          size="sm"
          variant="ghost"
          icon={RotateCw}
          onClick={() => void flushNow()}
          aria-label="Retry saving"
          className={styles.retry}
        >
          {compact ? undefined : 'Retry'}
        </Button>
      )}
    </div>
  )
}
