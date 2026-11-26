/**
 * Tooltip of a week's booked state: booked - the hours and the SAP document
 * numbers; partly booked - booked and open hours and the open cells
 * ("Fri 20 Cooling Water North: 3 h"); changed - every cell whose hours
 * differ from the booking ("Tue 10 Plant Alpha: booked 5.25 h → now 4.25 h").
 * Long lists end with "… and 3 more".
 */
import { bookedDocumentNos, type DayBookingStatus } from '@shared/booking'
import { splitTargetKey, targetName } from '@shared/projects'
import type { IsoDate } from '@shared/types'
import { useAppStore, useProjectsById } from '@renderer/data'
import { useFormat, useT } from '@renderer/i18n'
import type { BookingCell, WeekBookingDetails } from '../logic/weekBooking'
import styles from './BookingStateTip.module.css'

/** At most this many cells are listed. */
const MAX_LINES = 6

export interface BookingStateTipProps {
  status: DayBookingStatus
  details: WeekBookingDetails
  start: IsoDate
}

export function BookingStateTip({ status, details, start }: BookingStateTipProps) {
  const t = useT()
  const fmt = useFormat()
  const byId = useProjectsById()
  const bookings = useAppStore((s) => s.data.bookings)
  const hours = (hc: number) => fmt.hours(hc, { trimZeros: true })
  const name = (key: string) => targetName(byId, splitTargetKey(key)) ?? t('common.unknownProject')
  const day = (c: BookingCell) =>
    c.date ? fmt.weekdayDay(c.date) : t('timesheet.figures.wholeWeek')

  const list = (cells: BookingCell[], line: (c: BookingCell) => string) => (
    <ul className={styles.list}>
      {cells.slice(0, MAX_LINES).map((c) => (
        <li key={`${c.date ?? 'week'}|${c.key}`}>{line(c)}</li>
      ))}
      {cells.length > MAX_LINES && (
        <li className={styles.muted}>
          {t('timesheet.booking.tipMore', { count: cells.length - MAX_LINES })}
        </li>
      )}
    </ul>
  )

  if (status === 'booked') {
    const docs = new Set<string>()
    for (const c of details.booked) {
      const nos = bookedDocumentNos(bookings, c.date ?? start, c.key, c.date ? 'day' : 'week')
      for (const no of nos.split(', ')) if (no) docs.add(no)
    }
    return (
      <>
        <b>{t('timesheet.booking.tipBooked', { hours: hours(details.bookedHc) })}</b>
        {docs.size > 0 && (
          <div className={styles.muted}>
            {t('timesheet.cell.bookedDocument', { number: [...docs].join(', ') })}
          </div>
        )}
      </>
    )
  }
  if (status === 'partial') {
    return (
      <>
        <b>
          {t('timesheet.booking.tipPartial', {
            booked: hours(details.bookedHc),
            open: hours(details.openHc)
          })}
        </b>
        {list(details.open, (c) =>
          t('timesheet.booking.tipOpenLine', {
            day: day(c),
            name: name(c.key),
            hours: hours(c.nowHc - c.bookedHc)
          })
        )}
      </>
    )
  }
  if (status === 'changed') {
    return (
      <>
        <b>{t('timesheet.booking.tipChanged')}</b>
        {list(details.changed, (c) =>
          t('timesheet.booking.tipChangedLine', {
            day: day(c),
            name: name(c.key),
            booked: hours(c.bookedHc),
            now: hours(c.nowHc)
          })
        )}
      </>
    )
  }
  return null
}
