import { useRef, useState } from 'react'
import { useSystemInfo } from '@renderer/data'
import { TopBarSlotContext } from '@renderer/common'
import { useT } from '@renderer/i18n'
import { Banner, ConfirmHost, ToastViewport, cx } from '@renderer/ui'
import { useNavInput } from './navInput'
import { useNav } from './navStore'
import { useGlobalShortcuts } from './shortcuts'
import { CloseGuardDialog } from './CloseGuardDialog'
import { ConflictDialog } from './ConflictDialog'
import { Sidebar } from './Sidebar/Sidebar'
import { useSidebarCollapsed } from './Sidebar/useSidebarCollapsed'
import { TopBar } from './TopBar/TopBar'
import { UpdatePrompt } from './UpdatePrompt'
import { useContentScroll } from './useContentScroll'
import { ViewErrorBoundary } from './ViewErrorBoundary'
import { getView } from './views'
import styles from './AppShell.module.css'

/**
 * The window layout once data is loaded: sidebar | (top bar, warnings, view).
 * Also mounts the toast viewport, the confirm dialog host and the saving
 * questions (files changed elsewhere, closing with unsaved changes), and installs the
 * global keyboard shortcuts and the back / forward inputs.
 */
export function AppShell() {
  const [collapsed, setCollapsed] = useSidebarCollapsed()
  const [slot, setSlot] = useState<HTMLDivElement | null>(null)
  const viewId = useNav((s) => s.view)
  const view = getView(viewId)
  const View = view.component
  const info = useSystemInfo()
  const corrupt = info?.corruptFiles ?? []
  // Files that failed the data check on load: opened anyway, shown here (not blocking).
  const problems = info?.dataProblems ?? []
  const t = useT()
  const content = useRef<HTMLElement>(null)
  useContentScroll(content)
  useGlobalShortcuts()
  useNavInput()

  return (
    <div className={styles.shell}>
      <Sidebar collapsed={collapsed} onCollapsedChange={setCollapsed} />
      <TopBarSlotContext.Provider value={slot}>
        <div className={styles.main}>
          <TopBar slotRef={setSlot} />
          {corrupt.length > 0 && (
            <Banner tone="danger" title={t('shell.corruptTitle')} className={styles.banner}>
              {t('shell.corruptText', { files: corrupt.join(', ') })}
            </Banner>
          )}
          {problems.length > 0 && (
            <Banner tone="warning" title={t('saving.loaded.title')} className={styles.banner}>
              {t('saving.loaded.text', { places: problems.map((p) => p.place).join('; ') })}
            </Banner>
          )}
          <main
            ref={content}
            className={cx(styles.content, !view.fullBleed && styles.padded)}
            id="main-content"
          >
            <ViewErrorBoundary key={viewId} viewLabel={t(view.labelKey)}>
              <View />
            </ViewErrorBoundary>
          </main>
        </div>
      </TopBarSlotContext.Provider>
      <ToastViewport />
      <ConfirmHost />
      <UpdatePrompt />
      <ConflictDialog />
      <CloseGuardDialog />
    </div>
  )
}
