/**
 * The column names of the SAP booking table in the current language (German
 * uses SAP's own field names). Used for table headers, the settings and the
 * optional header row of "Copy for SAP".
 */
import { useMemo } from 'react'
import { BOOKING_COLUMNS } from '@shared/booking'
import type { BookingColumn } from '@shared/types'
import { useT } from '@renderer/i18n'

export function useBookingColumnLabels(): Record<BookingColumn, string> {
  const t = useT()
  return useMemo(
    () =>
      Object.fromEntries(
        BOOKING_COLUMNS.map((column) => [column, t(`bookingColumns.${column}`)])
      ) as Record<BookingColumn, string>,
    [t]
  )
}