/** Settings > Appearance: theme, language of the app, show weekends. */
import type { LanguageSetting, UiSettings } from '@shared/types'
import { updateUi, useSettings } from '@renderer/data'
import { systemLanguage, useT } from '@renderer/i18n'
import { resolveLanguage } from '@shared/util'
import { Field, SegmentedControl, Switch } from '@renderer/ui'
import { SettingsSection } from '../parts/SettingsSection'
import styles from '../parts/settings.module.css'

export function AppearanceSection() {
  const t = useT()
  const ui = useSettings().ui
  const systemLang = resolveLanguage('system', systemLanguage())
  return (
    <SettingsSection title={t('settings.sections.appearance')}>
      <div className={styles.fields}>
        <Field label={t('settings.appearance.theme')}>
          <SegmentedControl<UiSettings['theme']>
            aria-label={t('settings.appearance.theme')}
            value={ui.theme}
            onChange={(theme) => updateUi({ theme })}
            options={[
              { value: 'system', label: t('shell.themes.system') },
              { value: 'light', label: t('shell.themes.light') },
              { value: 'dark', label: t('shell.themes.dark') }
            ]}
          />
        </Field>
        <Field
          label={t('settings.appearance.language')}
          hint={t('settings.appearance.languageHint')}
        >
          <SegmentedControl<LanguageSetting>
            aria-label={t('settings.appearance.language')}
            value={ui.language}
            onChange={(language) => updateUi({ language })}
            options={[
              {
                value: 'system',
                label: t('shell.languageSystem', {
                  language: t(`common.languageNames.${systemLang}`)
                })
              },
              { value: 'en', label: t('common.languageNames.en') },
              { value: 'de', label: t('common.languageNames.de') }
            ]}
          />
        </Field>
        <div>
          <Switch
            checked={ui.showWeekends}
            onChange={(showWeekends) => updateUi({ showWeekends })}
            label={t('settings.appearance.weekends')}
          />
          <p className={styles.muted}>{t('settings.appearance.weekendsHint')}</p>
        </div>
      </div>
    </SettingsSection>
  )
}
