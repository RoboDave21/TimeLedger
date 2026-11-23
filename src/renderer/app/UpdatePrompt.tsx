/**
 * The question when an update has finished downloading (docs/features/updates.md):
 * "Version x is ready. Install and restart?" (installer) or "... Restart to use
 * it." (screen files). Asked once per version; Later leaves the restart button
 * in Settings > Updates and the dot on Settings. Renders nothing itself.
 */
import { useEffect, useRef } from 'react'
import { summarizeUpdates } from '@shared/updates'
import { useUpdateRestart } from '@renderer/common'
import { useUpdateState } from '@renderer/data'
import { currentT } from '@renderer/i18n'
import { confirm } from '@renderer/ui'

export function UpdatePrompt() {
  const state = useUpdateState()
  const restart = useUpdateRestart()
  const asked = useRef('')

  useEffect(() => {
    if (!state) return
    const s = summarizeUpdates(state)
    if (s.kind !== 'ready') return
    const key = `${s.action}:${s.version}`
    if (asked.current === key) return
    asked.current = key
    const t = currentT()
    void confirm({
      title: t('updates.prompt.title', { version: s.version }),
      message: s.action === 'install' ? t('updates.prompt.install') : t('updates.prompt.restart'),
      confirmLabel: s.action === 'install' ? t('updates.installRestart') : t('updates.restart'),
      cancelLabel: t('updates.later')
    }).then((ok) => (ok ? restart() : undefined))
  }, [state, restart])

  return null
}
