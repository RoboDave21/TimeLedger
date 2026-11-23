import { useEffect } from 'react'
import {
  initStore,
  reportScreenReady,
  useLoadStatus,
  useSettings,
  watchUpdates
} from '@renderer/data'
import { useApplyLanguage } from '@renderer/i18n'
import { AppShell } from './AppShell'
import { LoadErrorScreen, LoadingScreen } from './StartupScreens'
import { useApplyTheme } from './theme'

/**
 * Root component: loads the data once, keeps the theme and the language in
 * sync with the settings, and shows loading / error / the app shell. Once the
 * start has ended (data or the load error shown) it tells main that these
 * screen files work (docs/features/updates.md).
 */
export function App() {
  const { status, errorMessage } = useLoadStatus()
  const { theme, language } = useSettings().ui

  useEffect(() => {
    void initStore()
    watchUpdates()
  }, [])

  useEffect(() => {
    if (status !== 'loading') reportScreenReady()
  }, [status])

  // Until the data is loaded the settings are defaults; keep the cached theme meanwhile.
  useApplyTheme(status === 'ready' ? theme : null)
  useApplyLanguage(status === 'ready' ? language : null)

  if (status === 'loading') return <LoadingScreen />
  if (status === 'error') return <LoadErrorScreen message={errorMessage} />
  return <AppShell />
}
