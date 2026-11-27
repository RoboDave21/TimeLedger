/** "24 December free" / "31 December free": one switch each, for every year (exceptions per year stay). */
import { COMPANY_DAY_KEYS, companyDaySwitch } from '@shared/calendar'
import { setCompanyDaySwitch, useSettings } from '@renderer/data'
import { useT } from '@renderer/i18n'
import { Switch } from '@renderer/ui'
import { SettingsGroup } from '../../parts/SettingsSection'
import styles from '../../parts/settings.module.css'

export function CompanyDaySwitches() {
  const t = useT()
  const { companyDays } = useSettings()
  return (
    <SettingsGroup
      title={t('holidaySettings.companyTitle')}
      hint={t('holidaySettings.switchesHint')}
    >
      <div className={styles.inlineRow}>
        {COMPANY_DAY_KEYS.map((key) => (
          <Switch
            key={key}
            checked={companyDaySwitch(companyDays, key)}
            onChange={(on) => setCompanyDaySwitch(key, on)}
            label={t(`holidaySettings.${key}`)}
          />
        ))}
      </div>
    </SettingsGroup>
  )
}
