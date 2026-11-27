import { useState } from 'react'
import { OctagonX } from 'lucide-react'
import { chooseFolderAfterLoadError, errorMessage, isBrowserPreview } from '@renderer/data'
import { useT } from '@renderer/i18n'
import { Button, EmptyState, Spinner } from '@renderer/ui'
import styles from './AppShell.module.css'

/** Shown while the data loads. Fades in after a moment so fast starts show nothing. */
export function LoadingScreen() {
  const t = useT()
  return (
    <div className={styles.fullPage}>
      <div className={styles.loading} role="status">
        <Spinner size="lg" />
        <span>{t('shell.loading')}</span>
      </div>
    </div>
  )
}

/**
 * Shown when the data could not be loaded at all (the message names the
 * folder or file and why). Try again, or choose another data folder - e.g.
 * when the configured one is on a drive that is not connected.
 */
export function LoadErrorScreen({ message }: { message?: string }) {
  const t = useT()
  // Why the folder just chosen was refused (nothing changed then).
  const [refused, setRefused] = useState<string | null>(null)
  return (
    <div className={styles.fullPage}>
      <EmptyState
        icon={OctagonX}
        title={t('shell.loadErrorTitle')}
        text={
          <>
            {message ?? t('shell.loadErrorUnknown')}
            <br />
            {t('shell.loadErrorHint')}
            {refused && (
              <>
                <br />
                <strong>{refused}</strong>
              </>
            )}
          </>
        }
        action={
          <div className={styles.loadErrorActions}>
            <Button variant="primary" onClick={() => window.location.reload()}>
              {t('shell.tryAgain')}
            </Button>
            {!isBrowserPreview() && (
              <Button
                onClick={() =>
                  void chooseFolderAfterLoadError().catch((err) => setRefused(errorMessage(err)))
                }
              >
                {t('saving.loadError.chooseFolder')}
              </Button>
            )}
          </div>
        }
      />
    </div>
  )
}
