/**
 * Settings > Updates in the browser preview: the same rows, greyed, with the
 * reason as the intro (there is no program to update in a browser).
 */
import { RefreshCw, RotateCcw } from 'lucide-react'
import { useT } from '@renderer/i18n'
import { Button, Switch } from '@renderer/ui'
import { SettingsGroup, SettingsSection } from '../../parts/SettingsSection'
import styles from '../../parts/settings.module.css'
import own from './updates.module.css'

export function UpdatesPreview() {
  const t = useT()
  return (
    <SettingsSection title={t('settings.sections.updates')} intro={t('updates.previewOnly')}>
      <div className={own.greyed}>
        <SettingsGroup title={t('updates.version')}>
          <span className={styles.mono}>{t('updates.previewVersion')}</span>
        </SettingsGroup>
        <SettingsGroup title={t('updates.status')}>
          <span className={own.state}>{t('updates.states.notSetUp')}</span>
          <div className={styles.actions}>
            <Button size="sm" icon={RefreshCw} disabled>
              {t('updates.checkNow')}
            </Button>
            <Button size="sm" variant="primary" icon={RotateCcw} disabled>
              {t('updates.restart')}
            </Button>
          </div>
        </SettingsGroup>
        <SettingsGroup>
          <Switch checked disabled onChange={() => undefined} label={t('updates.auto')} />
        </SettingsGroup>
      </div>
    </SettingsSection>
  )
}
