/** Settings > Profile: names, personnel number, cost center and activity type for the SAP table. */
import type { Profile } from '@shared/types'
import { updateProfile, useSettings } from '@renderer/data'
import { useT, type MessageKey } from '@renderer/i18n'
import { ProfileGapNote } from '@renderer/common'
import { CommitTextInput, Field } from '@renderer/ui'
import { SettingsSection } from '../parts/SettingsSection'
import styles from '../parts/settings.module.css'

function ProfileField({
  field,
  labelKey,
  hintKey
}: {
  field: keyof Profile
  labelKey: MessageKey
  hintKey?: MessageKey
}) {
  const t = useT()
  const value = useSettings().profile[field]
  // A quiet hint, not a block: SAP personnel numbers are digits only.
  const notDigits = field === 'personnelNo' && /\D/.test(value.trim())
  const hint = notDigits ? t('settings.profile.personnelNoDigits') : hintKey ? t(hintKey) : undefined
  return (
    <Field label={t(labelKey)} hint={hint}>
      <CommitTextInput value={value} onCommit={(text) => updateProfile({ [field]: text })} />
    </Field>
  )
}

export function ProfileSection() {
  const t = useT()
  return (
    <SettingsSection title={t('settings.sections.profile')} intro={t('settings.profile.intro')}>
      <div className={styles.fields}>
        <ProfileGapNote />
        <div className={styles.pair}>
          <ProfileField field="firstName" labelKey="settings.profile.firstName" />
          <ProfileField
            field="lastName"
            labelKey="settings.profile.lastName"
            hintKey="settings.profile.namesHint"
          />
        </div>
        <div className={styles.pair}>
          <ProfileField
            field="personnelNo"
            labelKey="settings.profile.personnelNo"
            hintKey="settings.profile.personnelNoHint"
          />
          <div />
        </div>
        <div className={styles.pair}>
          <ProfileField
            field="costCenter"
            labelKey="settings.profile.costCenter"
            hintKey="settings.profile.costCenterHint"
          />
          <ProfileField
            field="activityType"
            labelKey="settings.profile.activityType"
            hintKey="settings.profile.activityTypeHint"
          />
        </div>
      </div>
    </SettingsSection>
  )
}
