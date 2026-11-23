/**
 * Settings > Updates (docs/features/updates.md): the version running (and the
 * screen files when a small update runs), the state in plain words with the
 * time of the last check, "Check now", the one button for a ready update, and
 * "Check for updates automatically at start". In the browser preview the same
 * rows show greyed with the reason (UpdatesPreview).
 */
import { useState } from 'react'
import { Download, RefreshCw, RotateCcw } from 'lucide-react'
import { summarizeUpdates } from '@shared/updates'
import { useUpdateRestart } from '@renderer/common'
import {
  checkForUpdatesNow,
  isBrowserPreview,
  setAutoUpdateCheck,
  useUpdateState
} from '@renderer/data'
import { useLanguage, useT } from '@renderer/i18n'
import { Button, Switch } from '@renderer/ui'
import { lastCheckedText, updateStateText } from '../logic/updateText'
import { SettingsGroup, SettingsSection } from '../parts/SettingsSection'
import { UpdatesPreview } from './updates/UpdatesPreview'
import styles from '../parts/settings.module.css'
import own from './updates/updates.module.css'

export function UpdatesSection() {
  const t = useT()
  const lang = useLanguage()
  const state = useUpdateState()
  const restart = useUpdateRestart()
  const [restarting, setRestarting] = useState(false)

  if (isBrowserPreview()) return <UpdatesPreview />

  const summary = state ? summarizeUpdates(state) : null
  const ready = summary?.kind === 'ready' ? summary : null
  const busy = summary?.kind === 'checking' || summary?.kind === 'downloading'
  const hint =
    summary?.kind === 'notSetUp'
      ? t('updates.notSetUpHint')
      : summary?.kind === 'error'
        ? t('updates.errorHint')
        : busy
          ? t('updates.busy')
          : !ready
            ? t('updates.nothingReady')
            : null

  const onRestart = async (): Promise<void> => {
    setRestarting(true)
    try {
      await restart()
    } finally {
      setRestarting(false)
    }
  }

  return (
    <SettingsSection title={t('settings.sections.updates')} intro={t('updates.intro')}>
      <SettingsGroup title={t('updates.version')}>
        <div className={styles.stack}>
          <span className={styles.mono}>
            {t('updates.programVersion', { version: state?.appVersion ?? '' })}
          </span>
          {state?.screenVersion && (
            <span className={styles.muted}>
              {t('updates.screenVersion', { version: state.screenVersion })}
            </span>
          )}
        </div>
      </SettingsGroup>
      <SettingsGroup title={t('updates.status')}>
        {summary && (
          <div className={styles.stack} aria-live="polite">
            <span className={summary.kind === 'error' ? own.stateError : own.state}>
              {updateStateText(lang, summary)}
            </span>
            {summary.kind !== 'notSetUp' && (
              <span className={styles.muted}>
                {lastCheckedText(lang, state?.lastCheck ?? 0, Date.now())}
              </span>
            )}
          </div>
        )}
        <div className={styles.actions}>
          <Button
            size="sm"
            icon={RefreshCw}
            disabled={!state?.enabled || busy}
            loading={summary?.kind === 'checking'}
            onClick={() => void checkForUpdatesNow()}
          >
            {t('updates.checkNow')}
          </Button>
          <Button
            size="sm"
            variant="primary"
            icon={ready?.action === 'install' ? Download : RotateCcw}
            disabled={!ready}
            loading={restarting}
            onClick={() => void onRestart()}
          >
            {ready?.action === 'install' ? t('updates.installRestart') : t('updates.restart')}
          </Button>
        </div>
        {hint && <p className={styles.muted}>{hint}</p>}
      </SettingsGroup>
      <SettingsGroup>
        <div className={styles.stack}>
          <Switch
            checked={state?.autoCheck ?? true}
            disabled={!state?.enabled}
            onChange={(on) => void setAutoUpdateCheck(on)}
            label={t('updates.auto')}
          />
          <p className={styles.muted}>{t('updates.autoHint')}</p>
        </div>
      </SettingsGroup>
    </SettingsSection>
  )
}
