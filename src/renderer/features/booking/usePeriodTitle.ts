/**
 * The chosen period's name for the screen itself (heading, top bar, dialogs,
 * toasts) in the UI language: "November 2026", "Week 46 November 2026". Only
 * the booking text and what is copied to SAP use the SAP period language from
 * the settings (`model.table.periodLabel`).
 */
import { periodLabel, type BookingPeriod } from '@shared/booking'
import { useLanguage } from '@renderer/i18n'

export function usePeriodTitle(period: BookingPeriod): string {
  return periodLabel(period, useLanguage())
}
