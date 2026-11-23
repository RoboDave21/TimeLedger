import type { UpdatePrefsPatch } from '@shared/types'
import { checkForUpdates, requestRestart, setUpdatePrefs, updateState } from '../updates/updater'
import { getMainWindow } from '../window'
import type { HandlerMap } from './types'
import { expectObject } from './validate'

/** Settings > Updates: state, Check now, the automatic check, the one restart button. */
export function updateHandlers(): Pick<
  HandlerMap,
  'getUpdateState' | 'checkForUpdates' | 'setUpdatePrefs' | 'restartForUpdate'
> {
  return {
    getUpdateState: () => updateState(),
    checkForUpdates: () => checkForUpdates(),
    setUpdatePrefs: (patch) => {
      const p = expectObject(patch, 'Update settings')
      const clean: UpdatePrefsPatch = {}
      if (typeof p.autoCheck === 'boolean') clean.autoCheck = p.autoCheck
      return setUpdatePrefs(clean)
    },
    restartForUpdate: () => {
      if (!requestRestart()) return false
      // Closing runs the normal save-on-close path; index.ts then installs or starts again.
      getMainWindow()?.close()
      return true
    }
  }
}
