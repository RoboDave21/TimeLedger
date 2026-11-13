import { Component, Fragment, type ErrorInfo, type ReactNode } from 'react'
import { TriangleExclamationPoint } from 'lucide-react'
import { currentT } from '@renderer/i18n'
import { Button, EmptyState } from '@renderer/ui'

interface Props {
  viewLabel: string
  children: ReactNode
}

interface State {
  error: Error | null
  /** Bumped by "Reload view" to remount the view from scratch. */
  attempt: number
}

/**
 * Catches a crash inside one view so the rest of the app (sidebar, saving,
 * other views) keeps working. The shell gives it `key={viewId}`, so switching
 * views also resets it. Data is safe: it lives in the store, not in the view.
 */
export class ViewErrorBoundary extends Component<Props, State> {
  state: State = { error: null, attempt: 0 }

  static getDerivedStateFromError(error: Error): Partial<State> {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error(`View "${this.props.viewLabel}" crashed`, error, info.componentStack)
  }

  render(): ReactNode {
    const { error, attempt } = this.state
    if (!error) return <Fragment key={attempt}>{this.props.children}</Fragment>
    // A class component cannot use hooks; the shell re-renders it on a language change.
    const t = currentT()
    return (
      <EmptyState
        icon={TriangleExclamationPoint}
        title={t('shell.viewErrorTitle', { view: this.props.viewLabel })}
        text={t('shell.viewErrorText', { message: error.message || String(error) })}
        action={
          <Button
            variant="primary"
            onClick={() => this.setState({ error: null, attempt: attempt + 1 })}
          >
            {t('shell.reloadView')}
          </Button>
        }
      />
    )
  }
}
