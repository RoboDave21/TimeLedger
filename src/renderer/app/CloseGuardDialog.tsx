/**
 * The window is closing but the changes are not on disk yet
 * (docs/features/data-storage.md "Save on close"): "Still saving..." while a
 * slow save runs, or - when saving failed - Retry (or "Save my version" after
 * a conflict) / Save a rescue copy... / Close anyway / Keep working. The
 * window stays open until one of them is chosen. Logic: data/closeGuard.ts.
 */
import {
  closeAnyway,
  closeRescue,
  closeRetry,
  errorMessage,
  keepWorking,
  useAppStore,
  useCloseGuard,
  useToday
} from '@renderer/data'
import { useT } from '@renderer/i18n'
import { Button, Modal } from '@renderer/ui'
import styles from './AppShell.module.css'

export function CloseGuardDialog() {
  const t = useT()
  const today = useToday()
  const { phase, busy, rescuedTo } = useCloseGuard()
  const saveState = useAppStore((s) => s.saveState)
  const saveProblem = useAppStore((s) => s.saveProblem)
  if (phase === 'idle') return null

  if (phase === 'saving') {
    return (
      <Modal
        open
        size="sm"
        hideClose
        onClose={() => undefined}
        title={t('saving.close.savingTitle')}
        footer={
          <Button variant="danger" onClick={closeAnyway}>
            {t('saving.close.closeAnyway')}
          </Button>
        }
      >
        <p>{t('saving.close.savingText')}</p>
      </Modal>
    )
  }

  const conflict = saveState === 'conflict'
  return (
    <Modal
      open
      size="md"
      onClose={keepWorking}
      title={t('saving.close.failedTitle')}
      footer={
        <>
          <Button onClick={keepWorking} disabled={busy}>
            {t('saving.close.keepWorking')}
          </Button>
          <Button variant="danger" onClick={closeAnyway} disabled={busy}>
            {t('saving.close.closeAnyway')}
          </Button>
          <Button
            onClick={() => void closeRescue(t('saving.close.rescueFileName', { date: today }))}
            disabled={busy}
          >
            {t('saving.close.rescue')}
          </Button>
          <Button variant="primary" onClick={() => void closeRetry()} disabled={busy}>
            {conflict ? t('saving.close.keepMine') : t('saving.close.retry')}
          </Button>
        </>
      }
    >
      <div className={styles.dialogText}>
        <p>{t('saving.close.failedText')}</p>
        {saveProblem && (
          <p>{t('saving.close.reason', { reason: errorMessage(new Error(saveProblem)) })}</p>
        )}
        {rescuedTo && <p>{t('saving.close.rescued', { path: rescuedTo })}</p>}
      </div>
    </Modal>
  )
}
