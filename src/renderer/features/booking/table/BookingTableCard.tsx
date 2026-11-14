/**
 * "What will be booked": the "Only hours not booked yet" switch, the booking
 * table (or why it is empty), the text for this booking, and the two main
 * actions "Mark as booked" and "Copy for SAP".
 */
import { CalendarCheck, CheckCheck, ClipboardCopy, Inbox } from 'lucide-react'
import type { BookingPeriod } from '@shared/booking'
import { goTo } from '@renderer/app/navStore'
import { useT } from '@renderer/i18n'
import { Button, EmptyState, Switch, Tooltip } from '@renderer/ui'
import type { BookingModel } from '../logic/bookingModel'
import { BookingTextField } from '../parts/BookingTextField'
import { setOnlyUnbooked, useBookingUi } from '../state/bookingUi'
import { useBookingCommands } from '../useBookingCommands'
import { usePeriodTitle } from '../usePeriodTitle'
import { BookingTable } from './BookingTable'
import styles from './BookingTable.module.css'

export function BookingTableCard({
  period,
  model
}: {
  period: BookingPeriod
  model: BookingModel
}) {
  const t = useT()
  const onlyUnbooked = useBookingUi((s) => s.onlyUnbooked)
  const commands = useBookingCommands()
  const { table, empty } = model
  const nothingToMark = model.toRecord.lines.length === 0
  const title = usePeriodTitle(period)

  const unbookedSwitch = (
    <Switch
      size="sm"
      checked={onlyUnbooked}
      disabled={!model.unbookedSwitchMatters}
      onChange={setOnlyUnbooked}
      label={t('booking.onlyUnbooked')}
    />
  )

  return (
    <section className={styles.card} aria-label={t('booking.table.label', { period: title })}>
      <div className={styles.toolbar}>
        {model.unbookedSwitchMatters ? (
          unbookedSwitch
        ) : (
          <Tooltip content={t('booking.onlyUnbookedNoEffect')}>
            <span tabIndex={0}>{unbookedSwitch}</span>
          </Tooltip>
        )}
        <Tooltip content={t('booking.table.formatHint')}>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => goTo('settings', { section: 'booking' })}
          >
            {t('booking.table.changeFormat')}
          </Button>
        </Tooltip>
      </div>

      {empty ? (
        <EmptyState
          size="sm"
          icon={empty === 'allBooked' ? CalendarCheck : Inbox}
          title={t(
            empty === 'allBooked' ? 'booking.empty.allBookedTitle' : 'booking.empty.noHoursTitle'
          )}
          text={t(
            empty === 'allBooked' ? 'booking.empty.allBookedText' : 'booking.empty.noHoursText'
          )}
          action={
            empty === 'noHours' ? (
              <Button
                size="sm"
                onClick={() => goTo('timesheet', { date: period.range.from, from: 'booking' })}
              >
                {t('booking.empty.openTimesheet')}
              </Button>
            ) : undefined
          }
        />
      ) : (
        <BookingTable model={model} title={title} />
      )}

      {!empty && (
        <div className={styles.footer}>
          <BookingTextField period={period} />
          <div className={styles.actions}>
            <Tooltip content={t('booking.actions.nothingToMark')} disabled={!nothingToMark}>
              <span>
                <Button
                  icon={CheckCheck}
                  disabled={nothingToMark}
                  onClick={() => void commands.markBooked(model, title)}
                >
                  {t('booking.actions.markBooked')}
                </Button>
              </span>
            </Tooltip>
            <Button
              variant="primary"
              icon={ClipboardCopy}
              disabled={table.lines.length === 0}
              onClick={() => void commands.copyLines(table.lines)}
            >
              {t('booking.actions.copyForSap')}
            </Button>
          </div>
        </div>
      )}
    </section>
  )
}
