import { useState } from 'react'
import { useSystemInfo } from '@renderer/data'
import { TopBarSlotContext } from '@renderer/common'
import { Banner, ConfirmHost, ToastViewport, cx } from '@renderer/ui'
import { useNav } from './navStore'
import { useGlobalShortcuts } from './shortcuts'
import { Sidebar } from './Sidebar/Sidebar'
import { useSidebarCollapsed } from './Sidebar/useSidebarCollapsed'
import { TopBar } from './TopBar/TopBar'
import { ViewErrorBoundary } from './ViewErrorBoundary'
import { getView } from './views'
import styles from './AppShell.module.css'

/**
 * The window layout once data is loaded: sidebar | (top bar, warnings, view).
 * Also mounts the toast viewport and the confirm dialog host, and installs the
 * global keyboard shortcuts.
 */
export function AppShell() {
  const [collapsed, setCollapsed] = useSidebarCollapsed()
  const [slot, setSlot] = useState<HTMLDivElement | null>(null)
  const viewId = useNav((s) => s.view)
  const view = getView(viewId)
  const View = view.component
  const corrupt = useSystemInfo()?.corruptFiles ?? []
  useGlobalShortcuts()

  return (
    <div className={styles.shell}>
      <Sidebar collapsed={collapsed} onCollapsedChange={setCollapsed} />
      <TopBarSlotContext.Provider value={slot}>
        <div className={styles.main}>
          <TopBar slotRef={setSlot} />
          {corrupt.length > 0 && (
            <Banner
              tone="danger"
              title="Some data files could not be read"
              className={styles.banner}
            >
              {corrupt.join(', ')} - each was renamed (kept as "*.corrupt-...") and replaced by
              defaults. Restore a backup in Settings if data is missing.
            </Banner>
          )}
          <main className={cx(styles.content, !view.fullBleed && styles.padded)} id="main-content">
            <ViewErrorBoundary key={viewId} viewLabel={view.label}>
              <View />
            </ViewErrorBoundary>
          </main>
        </div>
      </TopBarSlotContext.Provider>
      <ToastViewport />
      <ConfirmHost />
    </div>
  )
}
