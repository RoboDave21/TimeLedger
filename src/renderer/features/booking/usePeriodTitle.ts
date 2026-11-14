/**
 * The chosen period's name for the screen itself (heading, top bar, dialogs,
 * toasts) in the UI language: "November 2026", "KW46 November 2026",
 * "KW 34 – 36 2026" (`logic/periodTitle.ts`). Only the booking text and what is
 * copied to SAP use the SAP period language from the settings
 * (`model.table.periodLabel`).
 */
import type { BookingPeriod } from '@shared/booking'
import { useLanguage } from '@renderer/i18n'
import { periodTitle } from './logic/periodTitle'

export function usePeriodTitle(period: BookingPeriod): string {
  return periodTitle(period, useLanguage())
}
