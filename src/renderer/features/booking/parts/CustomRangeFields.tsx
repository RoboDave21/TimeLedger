/**
 * From / To fields of a custom range, shown in the page header (the top bar
 * has no room for two date fields next to the period kinds in German at
 * 1100 px). Dates in the wrong order are swapped by `customPeriod`.
 */
import { customPeriod, type BookingPeriod } from '@shared/booking'
import { useT } from '@renderer/i18n'
import { DateInput } from '@renderer/ui'
import { setPeriod } from '../state/bookingUi'
import styles from './parts.module.css'

export function CustomRangeFields({ period }: { period: BookingPeriod }) {
  const t = useT()
  const { from, to } = period.range
  return (
    <span className={styles.range}>
      <label className={styles.rangeField}>
        <span>{t('booking.period.from')}</span>
        <DateInput
          size="sm"
          aria-label={t('booking.period.from')}
          value={from}
          onChange={(d) => d && setPeriod(customPeriod(d, to))}
        />
      </label>
      <label className={styles.rangeField}>
        <span>{t('booking.period.to')}</span>
        <DateInput
          size="sm"
          aria-label={t('booking.period.to')}
          value={to}
          onChange={(d) => d && setPeriod(customPeriod(from, d))}
        />
      </label>
    </span>
  )
}
