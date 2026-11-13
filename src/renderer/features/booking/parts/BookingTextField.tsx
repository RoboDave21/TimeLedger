/**
 * "Text for this booking": empty means the text comes from the template in
 * the settings (shown as placeholder); anything typed replaces the text of
 * every line for this export only. A hint says which rule applies.
 */
import { useId } from 'react'
import { RotateCcw } from 'lucide-react'
import { exampleBookingText, periodLabel, type BookingPeriod } from '@shared/booking'
import { useSettings } from '@renderer/data'
import { useT } from '@renderer/i18n'
import { IconButton, TextInput } from '@renderer/ui'
import { cleanOverride } from '../logic/lines'
import { setTextOverride, useBookingUi } from '../state/bookingUi'
import styles from './parts.module.css'

export function BookingTextField({ period }: { period: BookingPeriod }) {
  const t = useT()
  const settings = useSettings()
  const override = useBookingUi((s) => s.textOverride)
  const id = useId()
  const active = cleanOverride(override) !== ''
  const placeholder = exampleBookingText(settings, {
    periodLabel: periodLabel(period, settings.booking.periodLanguage),
    projectName: '',
    appendProjectName: false,
    sampleLastName: t('common.sample.lastName'),
    sampleFirstName: t('common.sample.firstName')
  })
  return (
    <div className={styles.textField}>
      <label htmlFor={id} className={styles.textLabel}>
        {t('booking.text.label')}
      </label>
      <div className={styles.textRow}>
        <TextInput
          id={id}
          size="sm"
          value={override}
          placeholder={placeholder}
          aria-describedby={`${id}-hint`}
          onChange={(e) => setTextOverride(e.target.value)}
        />
        {override !== '' && (
          <IconButton
            size="sm"
            icon={RotateCcw}
            label={t('booking.text.reset')}
            onClick={() => setTextOverride('')}
          />
        )}
      </div>
      <p id={`${id}-hint`} className={styles.textHint}>
        {active ? t('booking.text.hintOverride') : t('booking.text.hintTemplate')}
      </p>
    </div>
  )
}
