import { OctagonX } from 'lucide-react'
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

/** Shown when the data could not be loaded at all. */
export function LoadErrorScreen({ message }: { message?: string }) {
  const t = useT()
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
          </>
        }
        action={
          <Button variant="primary" onClick={() => window.location.reload()}>
            {t('shell.tryAgain')}
          </Button>
        }
      />
    </div>
  )
}
