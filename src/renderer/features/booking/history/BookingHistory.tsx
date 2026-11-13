/**
 * History: every booking marked as entered in SAP, newest first. Each can be
 * expanded to its stored lines, copied again, or taken back.
 */
import { useMemo } from 'react'
import { useAppStore } from '@renderer/data'
import { useT } from '@renderer/i18n'
import { historyEntries } from '../logic/history'
import { useBookingUi } from '../state/bookingUi'
import { HistoryItem } from './HistoryItem'
import styles from './BookingHistory.module.css'

export function BookingHistory() {
  const t = useT()
  const records = useAppStore((s) => s.data.bookings.records)
  const expanded = useBookingUi((s) => s.expandedRecords)
  const entries = useMemo(() => historyEntries(records), [records])
  return (
    <section className={styles.history} aria-labelledby="booking-history-title">
      <h3 id="booking-history-title" className={styles.title}>
        {t('booking.history.title')}
      </h3>
      {entries.length === 0 ? (
        <p className={styles.empty}>{t('booking.history.empty')}</p>
      ) : (
        <ul className={styles.list}>
          {entries.map((entry) => (
            <HistoryItem
              key={entry.record.id}
              entry={entry}
              expanded={expanded.includes(entry.record.id)}
            />
          ))}
        </ul>
      )}
    </section>
  )
}
