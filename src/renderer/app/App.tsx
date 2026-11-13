import { useEffect } from 'react'
import { initStore, useLoadStatus, useSettings } from '@renderer/data'
import { AppShell } from './AppShell'
import { LoadErrorScreen, LoadingScreen } from './StartupScreens'
import { useApplyTheme } from './theme'

/**
 * Root component: loads the data once, keeps the theme in sync with the
 * settings, and shows loading / error / the app shell.
 */
export function App() {
  const { status, errorMessage } = useLoadStatus()
  const theme = useSettings().ui.theme

  useEffect(() => {
    void initStore()
  }, [])

  // Until the data is loaded the settings are defaults; keep the cached theme meanwhile.
  useApplyTheme(status === 'ready' ? theme : null)

  if (status === 'loading') return <LoadingScreen />
  if (status === 'error') return <LoadErrorScreen message={errorMessage} />
  return <AppShell />
}
