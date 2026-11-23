/**
 * The one way to restart for a ready update (the "ready" question and
 * Settings > Updates): saves first; when saving fails, says so and stays open.
 */
import { useCallback } from 'react'
import { restartForUpdate } from '@renderer/data'
import { useT } from '@renderer/i18n'
import { toast } from '@renderer/ui'

export function useUpdateRestart(): () => Promise<void> {
  const t = useT()
  return useCallback(async () => {
    const result = await restartForUpdate()
    if (result === 'saveFailed') toast.error(t('updates.saveFailed'))
  }, [t])
}
