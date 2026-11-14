/**
 * Head of the Booking screen: the period's name (UI language), its dates (the
 * From / To fields for a custom range) and booking state, and the suggested
 * posting date (last day of the period) with a copy button.
 */
import { Copy } from 'lucide-react'
import type { BookingPeriod, DayBookingStatus } from '@shared/booking'
import { formatDateDe } from '@shared/calendar'
import type { IsoDate } from '@shared/types'
import { useFormat, useT, type Format } from '@renderer/i18n'
import { Badge, IconButton, Tooltip, type Tone } from '@renderer/ui'
import type { BookingModel } from '../logic/bookingModel'
import { postingDate } from '../logic/periodNav'
import { useBookingCommands } from '../useBookingCommands'
import { usePeriodTitle } from '../usePeriodTitle'
import { CustomRangeFields } from './CustomRangeFields'
import styles from './parts.module.css'

const STATUS_TONE: Record<DayBookingStatus, Tone> = {
  none: 'neutral',
  partial: 'neutral',
  booked: 'success',
  changed: 'warning'
}

/** "Thursday, 1 October 2026", "1 - 31 Oct 2026" or "28 Dec 2026 - 3 Jan 2027". */
function periodDates(fmt: Format, from: IsoDate, to: IsoDate): string {
  if (from === to) return fmt.dateLong(from)
  const year = from.slice(0, 4)
  if (year === to.slice(0, 4)) return `${fmt.dateRange(from, to)} ${year}`
  return `${fmt.dayMonthYear(from)} - ${fmt.dayMonthYear(to)}`
}

export function BookingHeader({ period, model }: { period: BookingPeriod; model: BookingModel }) {
  const t = useT()
  const fmt = useFormat()
  const commands = useBookingCommands()
  const posting = postingDate(period)
  const title = usePeriodTitle(period)
  const { from, to } = period.range
  return (
    <header className={styles.header}>
      <div className={styles.titleBlock}>
        <div className={styles.titleLine}>
          <h2 className={styles.title}>{title}</h2>
          <Badge tone={STATUS_TONE[model.status]}>{t(`booking.status.${model.status}`)}</Badge>
        </div>
        {period.kind === 'custom' ? (
          <CustomRangeFields period={period} />
        ) : (
          <span className={styles.dates}>{periodDates(fmt, from, to)}</span>
        )}
      </div>
      <div className={styles.posting}>
        <Tooltip content={t('booking.postingDate.tip')}>
          <span className={styles.postingLabel} tabIndex={0}>
            {t('booking.postingDate.label')}
          </span>
        </Tooltip>
        <span className={`num ${styles.postingValue}`}>{formatDateDe(posting)}</span>
        <IconButton
          size="sm"
          icon={Copy}
          label={t('booking.postingDate.copy')}
          onClick={() => void commands.copyPostingDate(posting)}
        />
      </div>
    </header>
  )
}
