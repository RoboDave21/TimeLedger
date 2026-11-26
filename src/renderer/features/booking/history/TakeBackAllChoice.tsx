/**
 * The checkbox in the "Take back this booking" question when other bookings
 * of the same period stay booked: "Take back all 2 bookings of October 2026"
 * (ticked). The question is a plain `confirm()`, so the choice is kept in a
 * holder the command reads afterwards (like `DocumentNoField`).
 */
import { useState } from 'react'
import { useT } from '@renderer/i18n'
import { Checkbox } from '@renderer/ui'
import styles from './BookingHistory.module.css'

export interface TakeBackAllHolder {
  all: boolean
}

interface Props {
  holder: TakeBackAllHolder
  /** How many bookings of the period "all" takes back (this one included). */
  count: number
  period: string
}

export function TakeBackAllChoice({ holder, count, period }: Props) {
  const t = useT()
  const [all, setAll] = useState(holder.all)
  return (
    <div className={styles.takeBackAll}>
      <Checkbox
        checked={all}
        onChange={(value) => {
          holder.all = value
          setAll(value)
        }}
        label={t('booking.history.takeBackAll', { count, period })}
      />
    </div>
  )
}
