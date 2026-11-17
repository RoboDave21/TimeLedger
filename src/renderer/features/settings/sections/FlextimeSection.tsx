/**
 * Settings > Flextime: start balance and start date, today's balance, the
 * monthly payout (rows, what they do in words, months without payout) and HR
 * corrections.
 */
import { HoursValue } from '@renderer/common'
import { updateFlextimeSettings, useFlextimeBalance, useSettings } from '@renderer/data'
import { useT } from '@renderer/i18n'
import { DateInput, Field, HoursInput } from '@renderer/ui'
import { AdjustmentList } from '../parts/AdjustmentList'
import { SettingsGroup, SettingsSection } from '../parts/SettingsSection'
import styles from '../parts/settings.module.css'
import { PayoutList } from './flextime/PayoutList'
import { PayoutSkips } from './flextime/PayoutSkips'
import { PayoutSummary } from './flextime/PayoutSummary'

/** Largest start balance that can be entered: 999 hours either way. */
const MAX_BALANCE_HC = 99900

export function FlextimeSection() {
  const t = useT()
  const flextime = useSettings().flextime
  const balance = useFlextimeBalance()
  return (
    <SettingsSection title={t('settings.sections.flextime')} intro={t('settings.flextime.intro')}>
      <div className={styles.pair}>
        <Field
          label={t('settings.flextime.startBalance')}
          hint={t('settings.flextime.startBalanceHint')}
        >
          <HoursInput
            explainRefusal
            className={styles.hoursField}
            value={flextime.startBalanceHc}
            allowNegative
            allowEmpty={false}
            maxHc={MAX_BALANCE_HC}
            onCommit={(hc) => hc !== null && updateFlextimeSettings({ startBalanceHc: hc })}
          />
        </Field>
        <Field label={t('settings.flextime.startDate')} hint={t('settings.flextime.startDateHint')}>
          <DateInput
            className={styles.dateField}
            value={flextime.startDate}
            onChange={(date) => date && updateFlextimeSettings({ startDate: date })}
          />
        </Field>
      </div>
      <div className={styles.stack}>
        <span className={styles.label}>{t('settings.flextime.current')}</span>
        <span className={styles.bigNumber}>
          <HoursValue hc={balance} showPlus toneBySign unit />
        </span>
      </div>
      <SettingsGroup
        title={t('settings.flextime.payouts')}
        hint={t('settings.flextime.payoutsHint')}
      >
        <PayoutList />
        <PayoutSummary />
      </SettingsGroup>
      {flextime.payouts.length > 0 && (
        <SettingsGroup
          title={t('settings.flextime.skipsTitle')}
          hint={t('settings.flextime.skipsHint')}
        >
          <PayoutSkips />
        </SettingsGroup>
      )}
      <SettingsGroup
        title={t('settings.flextime.corrections')}
        hint={t('settings.flextime.correctionsHint')}
      >
        <AdjustmentList kind="flextime" />
      </SettingsGroup>
    </SettingsSection>
  )
}
