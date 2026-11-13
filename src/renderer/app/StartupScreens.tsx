import { OctagonX } from 'lucide-react'
import { Button, EmptyState, Spinner } from '@renderer/ui'
import styles from './AppShell.module.css'

/** Shown while the data loads. Fades in after a moment so fast starts show nothing. */
export function LoadingScreen() {
  return (
    <div className={styles.fullPage}>
      <div className={styles.loading} role="status">
        <Spinner size="lg" />
        <span>Loading your data...</span>
      </div>
    </div>
  )
}

/** Shown when the data could not be loaded at all. */
export function LoadErrorScreen({ message }: { message?: string }) {
  return (
    <div className={styles.fullPage}>
      <EmptyState
        icon={OctagonX}
        title="TimeLedger could not load your data"
        text={
          <>
            {message ?? 'Unknown error.'}
            <br />
            Your files were not changed. Try again; if it keeps failing, check the data folder.
          </>
        }
        action={
          <Button variant="primary" onClick={() => window.location.reload()}>
            Try again
          </Button>
        }
      />
    </div>
  )
}
