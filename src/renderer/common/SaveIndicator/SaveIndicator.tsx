import { Check, CloudAlert, RotateCw } from 'lucide-react'
import { flushNow, useSaveState } from '@renderer/data'
import { useT } from '@renderer/i18n'
import { Button, Spinner, Tooltip, cx } from '@renderer/ui'
import styles from './SaveIndicator.module.css'

export interface SaveIndicatorProps {
  /** Icon only, text as tooltip (collapsed sidebar). */
  compact?: boolean
  className?: string
}

/**
 * Quiet save status: "Saved" (normal), "Saving..." (briefly after each edit),
 * a red "Not saved" with Retry when writing the files failed, or "Changed
 * elsewhere" when files changed on disk (Retry asks the conflict question again).
 */
export function SaveIndicator({ compact, className }: SaveIndicatorProps) {
  const state = useSaveState()
  const t = useT()
  const conflict = state === 'conflict'
  const kind = state === 'error' || conflict ? 'error' : state === 'saved' ? 'saved' : 'busy'
  const icon =
    kind === 'saved' ? (
      <Check size={14} aria-hidden />
    ) : kind === 'busy' ? (
      <Spinner size="sm" />
    ) : (
      <CloudAlert size={14} aria-hidden />
    )
  const label =
    kind === 'saved'
      ? t('ui.save.saved')
      : kind === 'busy'
        ? t('ui.save.saving')
        : conflict
          ? t('saving.indicator.conflict')
          : t('ui.save.notSaved')
  const tip =
    kind === 'saved'
      ? t('ui.save.savedTip')
      : kind === 'busy'
        ? t('ui.save.saving')
        : conflict
          ? t('saving.indicator.conflictTip')
          : t('ui.save.errorTip')

  return (
    <div className={cx(styles.root, styles[kind], className)} role="status" aria-live="polite">
      {compact ? (
        <Tooltip content={tip} placement="right">
          <span className={styles.icon} tabIndex={0} aria-label={tip}>
            {icon}
          </span>
        </Tooltip>
      ) : (
        <>
          <span className={styles.icon}>{icon}</span>
          <span className={styles.label} title={tip}>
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
          aria-label={t('ui.save.retryLabel')}
          className={styles.retry}
        >
          {compact ? undefined : t('common.retry')}
        </Button>
      )}
    </div>
  )
}
